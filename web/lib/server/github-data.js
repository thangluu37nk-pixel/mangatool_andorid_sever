import { validateDocument } from '../github-sync.js';
export class DataError extends Error {
  constructor(code, status = 503) { super(code); this.status = status; }
}
export function validateData(data, uid) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new DataError('invalid_identity', 401);
  try { validateDocument({ schemaVersion: 1, userId: uid, data }, uid); }
  catch { throw new DataError('invalid_document', 400); }
  if (Buffer.byteLength(JSON.stringify(data), 'utf8') > 880000) throw new DataError('document_too_large', 413);
  return data;
}
export class GitHubDataRepository {
  constructor({ owner, repo, token, branch = 'main' } = {}, fetcher = (...args) => fetch(...args)) {
    if (!token || !/^[A-Za-z0-9-]+$/.test(owner || '') || !/^[A-Za-z0-9_.-]+$/.test(repo || '') || ['.', '..'].includes(repo)) throw new DataError('storage_not_configured');
    this.origin = `https://api.github.com/repos/${owner}/${repo}`;
    this.token = token; this.branch = branch; this.fetcher = fetcher;
  }
  async request(url, options = {}) {
    return this.fetcher(url, { ...options, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, ...options.headers } });
  }
  async privateRepository() {
    const response = await this.request(this.origin);
    if (!response.ok) throw new DataError('storage_unavailable');
    if ((await response.json()).private !== true) throw new DataError('private_repository_required');
  }
  endpoint(uid) { validateData({}, uid); return `${this.origin}/contents/users/${uid}.json`; }
  async read(uid) {
    await this.privateRepository();
    const response = await this.request(`${this.endpoint(uid)}?ref=${encodeURIComponent(this.branch)}`);
    if (response.status === 404) return { data: {}, sha: null };
    if (!response.ok) throw new DataError('storage_unavailable');
    const file = await response.json();
    try {
      if (file.encoding !== 'base64' || typeof file.sha !== 'string') throw Error();
      const document = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
      validateDocument(document, uid); validateData(document.data, uid);
      return { data: document.data, sha: file.sha };
    } catch { throw new DataError('invalid_stored_document'); }
  }
  async write(uid, data, sha) {
    validateData(data, uid); await this.privateRepository();
    const document = { schemaVersion: 1, userId: uid, updatedAt: new Date().toISOString(), data };
    const response = await this.request(this.endpoint(uid), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branch: this.branch, message: 'Save MangaTool account data', content: Buffer.from(JSON.stringify(document)).toString('base64'), ...(sha ? { sha } : {}) }),
    });
    if ([409, 422].includes(response.status)) return null;
    if (!response.ok) throw new DataError('storage_write_failed');
    const result = await response.json();
    return { data, sha: result.content.sha };
  }
  async initialize(uid, guest) {
    validateData(guest, uid);
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await this.read(uid);
      if (existing.sha) return { ...existing, created: false };
      const saved = await this.write(uid, guest, null);
      if (saved) return { ...saved, created: true };
    }
    throw new DataError('concurrent_changes', 409);
  }
  async delete(uid) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const file = await this.read(uid);
      if (!file.sha) return;
      const response = await this.request(this.endpoint(uid), { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ branch: this.branch, message: 'Remove MangaTool account document', sha: file.sha }) });
      if (response.ok || response.status === 404) return;
      if (response.status !== 409) throw new DataError('storage_write_failed');
    }
    throw new DataError('concurrent_changes', 409);
  }
}
export function configuredRepository() {
  return new GitHubDataRepository({ owner: process.env.GITHUB_DATA_OWNER, repo: process.env.GITHUB_DATA_REPO, token: process.env.GITHUB_DATA_TOKEN, branch: process.env.GITHUB_DATA_BRANCH || 'main' });
}
