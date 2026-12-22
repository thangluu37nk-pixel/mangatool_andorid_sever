import { randomUUID } from 'node:crypto';
import { DataError, GitHubDataRepository } from './github-data.js';
import { seedCatalog } from '../catalog.js';
import { demoId } from './demo-auth.js';

export const collections = ['works', 'posts', 'users', 'categories', 'pages', 'banners', 'announcements', 'reports'];
export const normalize = value => String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replaceAll('đ', 'd');
export const ownerEmails = () => (process.env.ADMIN_GOOGLE_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
export const storageReady = () => Boolean(process.env.GITHUB_DATA_TOKEN && process.env.GITHUB_DATA_REPO && process.env.GITHUB_DATA_OWNER);
export function initialState() {
  return {
    schemaVersion: 1,
    works: seedCatalog().map(x => ({ ...x, publication: 'published', createdAt: new Date(0).toISOString() })),
    posts: [], users: [], banners: [], announcements: [], reports: [], audit: [],
    categories: [...new Set(seedCatalog().flatMap(x => x.tags))].map((name, i) => ({ id: `category-${i + 1}`, name, enabled: true })),
    pages: ['home', 'classify', 'following', 'community', 'profile'].map((id, i) => ({ id, title: ['Khám phá', 'Phân loại', 'Theo dõi', 'Cộng đồng', 'Cá nhân'][i], enabled: true, order: i })),
  };
}
export class ControlRepository extends GitHubDataRepository {
  async load() {
    await this.privateRepository();
    const response = await this.request(`${this.origin}/contents/admin/state.json?ref=${encodeURIComponent(this.branch)}`);
    if (response.status === 404) return { state: initialState(), revision: null };
    if (!response.ok) throw new DataError('storage_unavailable');
    try {
      const file = await response.json();
      const state = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
      if (file.encoding !== 'base64' || !file.sha || state.schemaVersion !== 1 || ![...collections, 'audit'].every(key => Array.isArray(state[key]))) throw Error();
      return { state, revision: file.sha };
    } catch { throw new DataError('invalid_control_document'); }
  }
  async save(state, revision, message = 'Update MangaTool administration') {
    const text = JSON.stringify(state);
    if (Buffer.byteLength(text) > 850000) throw new DataError('document_too_large', 413);
    const response = await this.request(`${this.origin}/contents/admin/state.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ branch: this.branch, message, content: Buffer.from(text).toString('base64'), ...(revision ? { sha: revision } : {}) }) });
    if ([409, 422].includes(response.status)) throw new DataError('concurrent_changes', 409);
    if (!response.ok) throw new DataError('storage_write_failed');
    return (await response.json()).content.sha;
  }
}
export const configuredControl = () => new ControlRepository({ owner: process.env.GITHUB_DATA_OWNER, repo: process.env.GITHUB_DATA_REPO, token: process.env.GITHUB_DATA_TOKEN, branch: process.env.GITHUB_DATA_BRANCH || 'main' });
export function audit(state, user, action, collection, id) {
  state.audit.unshift({ id: randomUUID(), actor: user.id, actorName: user.name, action, collection, target: id, at: new Date().toISOString() });
  state.audit = state.audit.slice(0, 150);
}
export function effectiveUser(user, record) {
  if (record && ['blocked', 'deleted'].includes(record.status)) throw new DataError('account_disabled', 403);
  const owner = (user.provider === 'google.com' && Boolean(user.verifiedEmail) && ownerEmails().includes(user.verifiedEmail.toLowerCase())) || (user.provider === 'local' && Boolean(process.env.ADMIN_DEMO_USERNAME && process.env.ADMIN_DEMO_PASSWORD_HASH) && user.id === demoId());
  return { ...user, name: record?.name || user.name, role: owner ? 'admin' : record?.role || 'reader', owner };
}
export async function accountAccess(user, registration = false, repo = configuredControl()) {
  if (user.provider === 'local' && (!process.env.ADMIN_DEMO_USERNAME || !process.env.ADMIN_DEMO_PASSWORD_HASH || user.id !== demoId())) throw new DataError('invalid_session', 401);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { state, revision } = await repo.load();
    let record = state.users.find(x => x.id === user.id);
    const effective = effectiveUser(user, record);
    if (record && !registration) return effective;
    const invite = user.provider === 'google.com' && user.verifiedEmail ? state.users.find(x => x.status === 'invited' && x.email === user.verifiedEmail.toLowerCase()) : null;
    const now = new Date().toISOString();
    if (!record) {
      record = { id: user.id, name: invite?.name || user.name, email: user.verifiedEmail || '', provider: user.provider, role: effective.owner ? 'admin' : invite?.role || 'reader', status: 'active', createdAt: now };
      state.users.push(record);
    }
    record.lastLoginAt = now;
    if (invite && !effective.owner) { record.role = invite.role; record.name = invite.name; }
    if (effective.owner) record.owner = true;
    if (user.verifiedEmail) record.email = user.verifiedEmail.toLowerCase();
    if (invite) state.users = state.users.filter(x => x.id !== invite.id);
    try { await repo.save(state, revision, 'Register MangaTool account'); return effectiveUser(user, record); }
    catch (error) { if (error.status !== 409 || attempt === 2) throw error; }
  }
}
export async function publicState(repo) {
  if (!repo && !storageReady()) return initialState();
  return (await (repo || configuredControl()).load()).state;
}
export const activeAuthor = (state, id) => !id || !state.users.some(x => x.id === id && ['blocked', 'deleted'].includes(x.status));
export const publishedWorks = state => state.works.filter(x => x.publication === 'published' && activeAuthor(state, x.ownerId));
export function publicWork(work, full = false) {
  const { id, title, author, format, accent = 'plum', cover = 'rain', rating = 0, reads = 0, status = 'ongoing', synopsis = '', tags = [], chapters = [] } = work;
  return { id, title, author, format, accent, cover, rating, reads, status, synopsis, tags, chapters: full ? chapters : chapters.map(({ id, title }) => ({ id, title })) };
}
