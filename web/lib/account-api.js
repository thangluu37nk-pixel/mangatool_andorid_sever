import { mergeData, equalData } from './github-sync.js';
import { remoteJson } from './remote-json.js';
export class AccountApi {
  constructor(getToken, fetcher = (...args) => fetch(...args)) { this.getToken = getToken; this.fetcher = fetcher; }
  async request(method, body) {
    const token = await this.getToken();
    const { response, body: result } = await remoteJson('/api/v1/me/data', { method, credentials: 'same-origin', headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }, this.fetcher);
    if (response.status === 409) return null;
    if (!response.ok || !result) throw Error(result?.error || 'server_unavailable');
    if (!result.user?.id || !result.data || (this.user && result.user.id !== this.user.id)) throw Error('invalid_session');
    this.user = result.user;
    return result;
  }
  async initialize(guest) {
    const existing = await this.read();
    if (existing.sha) return { ...existing, created: false };
    return this.request('POST', { data: guest });
  }
  async read() { return this.request('GET'); }
  async write(data, sha) { return Boolean(await this.request('PUT', { data, sha })); }
  async sync(base, getLocal, onConflicts) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await this.read(), local = getLocal();
      if (!remote.sha && Object.keys(base).length) { onConflicts({ data: local, remote: {}, conflicts: [...new Set([...Object.keys(base), ...Object.keys(local)])] }); return null; }
      const merged = mergeData(base, local, remote.data);
      if (merged.conflicts.length) { onConflicts({ ...merged, remote: remote.data }); return null; }
      if (equalData(merged.data, remote.data) || await this.write(merged.data, remote.sha)) return { data: merged.data, sent: local };
    }
    throw Error('concurrent_changes');
  }
}
