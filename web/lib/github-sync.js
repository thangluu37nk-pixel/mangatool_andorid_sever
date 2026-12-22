// Portable JSON format shared by the web and Android clients.
export const SYNC_VERSION = 1;
const missing = Symbol('missing');
function canonical(value) {
  if (value === missing) return '__missing__';
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
export function equalData(a, b) { return canonical(a) === canonical(b); }
export function mergeData(base, local, remote) {
  const data = {}, conflicts = [];
  for (const key of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
    const before = Object.hasOwn(base, key) ? base[key] : missing;
    const mine = Object.hasOwn(local, key) ? local[key] : missing;
    const theirs = Object.hasOwn(remote, key) ? remote[key] : missing;
    let selected;
    if (canonical(mine) === canonical(before)) selected = theirs;
    else if (canonical(theirs) === canonical(before) || canonical(mine) === canonical(theirs)) selected = mine;
    else { conflicts.push(key); selected = mine; }
    if (selected !== missing) data[key] = selected;
  }
  return { data, conflicts };
}
export function validateDocument(document, userId) {
  if (document?.schemaVersion !== SYNC_VERSION || document.userId !== String(userId) || !document.data || Array.isArray(document.data) || typeof document.data !== 'object') throw Error('invalid_document');
  for (const key of Object.keys(document.data)) if (['__proto__', 'prototype', 'constructor'].includes(key)) throw Error('invalid_document');
  return document;
}
export class GitHubSync {
  constructor(token, repo, fetcher = (...args) => fetch(...args)) {
    if (!/^[\w.-]+$/.test(repo) || repo === '.' || repo === '..') throw Error('invalid_repository');
    this.token = token; this.repo = repo; this.fetcher = fetcher;
  }
  async request(path, options = {}) {
    return this.fetcher(`https://api.github.com${path}`, { ...options, cache: 'no-store', redirect: 'error', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, ...options.headers } });
  }
  async connect() {
    const response = await this.request('/user');
    if (!response.ok) throw Error(response.status === 401 ? 'invalid_token' : `github_${response.status}`);
    const user = await response.json();
    if (!Number.isSafeInteger(user.id) || !/^[\w-]+$/.test(user.login)) throw Error('invalid_user');
    const repoResponse = await this.request(`/repos/${user.login}/${this.repo}`);
    if (!repoResponse.ok) throw Error(`repository_${repoResponse.status}`);
    const repo = await repoResponse.json();
    if (repo.private !== true || repo.owner?.id !== user.id || repo.permissions?.push !== true) throw Error('private_owned_repository_required');
    this.user = { id: String(user.id), login: user.login };
    this.endpoint = `/repos/${user.login}/${this.repo}/contents/users/${user.id}.json`;
    this.branch = repo.default_branch;
    return this.user;
  }
  async read() {
    if (!this.user) throw Error('not_connected');
    const response = await this.request(`${this.endpoint}?ref=${encodeURIComponent(this.branch)}`);
    if (response.status === 404) return { data: {}, sha: null };
    if (!response.ok) throw Error(`read_${response.status}`);
    const file = await response.json();
    if (file.encoding !== 'base64' || !file.sha || typeof file.content !== 'string') throw Error('invalid_document');
    const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, '')), char => char.charCodeAt(0));
    return { data: validateDocument(JSON.parse(new TextDecoder().decode(bytes)), this.user.id).data, sha: file.sha };
  }
  async write(data, sha) {
    if (!this.user) throw Error('not_connected');
    const document = { schemaVersion: SYNC_VERSION, userId: this.user.id, updatedAt: new Date().toISOString(), data };
    validateDocument(document, this.user.id);
    const bytes = new TextEncoder().encode(JSON.stringify(document));
    if (bytes.length > 900000) throw Error('document_too_large');
    let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
    const response = await this.request(this.endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ branch: this.branch, message: 'Sync MangaTool personal data', content: btoa(binary), ...(sha ? { sha } : {}) }) });
    if (response.status === 409 || response.status === 422) return false;
    if (!response.ok) throw Error(`write_${response.status}`);
    return true;
  }
  async sync(base, getLocal, onConflicts) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await this.read();
      const local = getLocal();
      if (remote.sha === null && Object.keys(base).length) {
        onConflicts({ data: local, remote: {}, conflicts: [...new Set([...Object.keys(base), ...Object.keys(local)])] });
        return null;
      }
      const merged = mergeData(base, local, remote.data);
      if (merged.conflicts.length) { onConflicts({ ...merged, remote: remote.data }); return null; }
      if (canonical(merged.data) === canonical(remote.data) || await this.write(merged.data, remote.sha)) return { data: merged.data, sent: local };
    }
    throw Error('concurrent_changes');
  }
}
