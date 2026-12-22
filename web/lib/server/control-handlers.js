import { randomUUID } from 'node:crypto';
import { authenticate, assertOrigin } from './social-auth.js';
import { DataError, configuredRepository } from './github-data.js';
import { configuredControl, collections, audit, normalize, publishedWorks, publicWork, publicState, activeAuthor } from './control-store.js';
import { readJson, work, simpleRecord, text, choice, identifier } from './control-validation.js';

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization, Cookie', 'X-Content-Type-Options': 'nosniff' };
const json = (body, status = 200) => Response.json(body, { status, headers });
const missing = () => { throw new DataError('not_found', 404); };
function revision(body, actual) { if (!Object.hasOwn(body, 'revision') || body.revision !== actual) throw new DataError('concurrent_changes', 409); }
export function controlHandlers({ auth = authenticate, repository = configuredControl, personalRepository = configuredRepository } = {}) {
  async function admin(request, segments = []) {
    try {
      assertOrigin(request);
      const user = await auth(request);
      if (!['admin', 'editor'].includes(user.role)) throw new DataError('admin_required', 403);
      if (segments[0] === 'session' && request.method === 'GET') return json({ user });
      const repo = repository(), snapshot = await repo.load(), { state } = snapshot;
      if (request.method === 'GET' && segments[0] === 'state') {
        const visible = structuredClone(state);
        if (user.role !== 'admin') { visible.users = []; visible.audit = []; }
        const q = normalize(new URL(request.url).searchParams.get('q'));
        if (q) for (const key of collections) visible[key] = visible[key].filter(x => normalize(JSON.stringify(x)).includes(q));
        return json({ ...snapshot, state: visible, user });
      }
      const [collection, id] = segments;
      if (!collections.includes(collection) || segments.length > 2) missing();
      if (user.role !== 'admin' && ['users', 'pages'].includes(collection)) throw new DataError('admin_required', 403);
      const body = await readJson(request); revision(body, snapshot.revision);
      if (request.method !== 'DELETE' && (!body.item || typeof body.item !== 'object' || Array.isArray(body.item))) throw new DataError('invalid_fields', 400);
      const old = state[collection].find(x => x.id === id);
      if (request.method !== 'POST' && !old) missing();
      const now = new Date().toISOString(); let item;
      if (request.method === 'DELETE') {
        if (collection === 'pages') throw new DataError('page_cannot_be_deleted', 400);
        if (collection === 'users') {
          if (old.id === user.id || old.owner) throw new DataError('protected_account', 409);
          if (old.status === 'invited') state.users = state.users.filter(x => x.id !== id);
          else { Object.assign(old, { status: 'deleted', name: 'Tài khoản đã xóa', email: '', role: 'reader', updatedAt: now, dataErased: false }); item = old; }
        } else if (collection === 'works' || collection === 'posts') { old[collection === 'works' ? 'publication' : 'status'] = 'archived'; old.updatedAt = now; item = old; }
        else state[collection] = state[collection].filter(x => x.id !== id);
      } else if (['POST', 'PUT'].includes(request.method)) {
        if (collection === 'users') {
          const name = text(body.item?.name, 160, true), role = choice(body.item?.role, ['reader', 'editor', 'admin']);
          if (old) {
            const status = choice(body.item.status, old.status === 'invited' ? ['invited'] : ['active', 'blocked']);
            if ((old.id === user.id || old.owner) && (status !== 'active' || role !== 'admin')) throw new DataError('protected_account', 409);
            item = { ...old, name, role, status, updatedAt: now };
          } else {
            const email = text(body.item?.email, 254, true).toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new DataError('invalid_email', 400);
            if (state.users.some(x => x.email === email && x.status !== 'deleted')) throw new DataError('account_exists', 409);
            item = { id: 'invite-' + randomUUID(), name, email, role, status: 'invited', provider: 'google.com', createdAt: now };
          }
        } else if (collection === 'works') {
          item = { ...old, ...work(body.item), rating: old?.rating || 0, reads: old?.reads || 0, updatedAt: now, createdAt: old?.createdAt || now };
          if (item.publication === 'rejected') item.reviewNote = text(body.item.reviewNote || '', 2000, true);
        } else if (collection === 'posts') {
          const kind = choice(body.item?.kind || old?.kind || 'post', ['post', 'comment']);
          const status = choice(body.item?.status, ['pending', 'approved', 'rejected', 'archived']);
          item = { ...old, id: old?.id || identifier(body.item?.id), title: text(body.item?.title, 160, true), body: text(body.item?.body, 20000, true), author: old?.author || user.name, kind, topic: text(body.item?.topic || 'reading', 80), status, target: old?.target || '', reviewNote: text(body.item?.reviewNote || '', 2000, status === 'rejected'), createdAt: old?.createdAt || now, updatedAt: now };
        } else item = { ...old, ...simpleRecord(collection, body.item), updatedAt: now, createdAt: old?.createdAt || now };
        if (old && collection !== 'users' && item.id !== id) throw new DataError('immutable_id', 400);
        if (!old && state[collection].some(x => x.id === item.id)) throw new DataError('duplicate_id', 409);
        if (collection === 'banners' && !state.works.some(x => x.id === item.workId && x.publication === 'published')) throw new DataError('work_not_published', 400);
        if (collection === 'pages' && item.enabled === false && !state.pages.some(x => x.id !== item.id && x.enabled)) throw new DataError('last_page_required', 400);
        if (old) state[collection] = state[collection].map(x => x.id === id ? item : x); else { if (state[collection].length >= 1000) throw new DataError('collection_limit', 413); state[collection].push(item); }
      } else throw new DataError('method_not_allowed', 405);
      audit(state, user, request.method.toLowerCase(), collection, item?.id || id);
      let next = await repo.save(state, snapshot.revision);
      if (request.method === 'DELETE' && collection === 'users' && old.status !== 'invited') {
        try {
          await personalRepository().delete(id);
          const latest = await repo.load();
          const deleted = latest.state.users.find(x => x.id === id);
          if (deleted?.status === 'deleted') { deleted.dataErased = true; next = await repo.save(latest.state, latest.revision); }
        } catch { return json({ item, revision: next, warning: 'account_disabled_cleanup_pending' }); }
      }
      return json({ item: item || null, revision: next }, request.method === 'POST' ? 201 : 200);
    } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
  }
  async function submissions(request) {
    try {
      assertOrigin(request); const user = await auth(request), repo = repository(), { state, revision: current } = await repo.load();
      if (request.method === 'GET') return json({ revision: current, items: [...state.posts.map(x => ({ ...x, type: x.kind })), ...state.works.filter(x => x.ownerId).map(x => ({ ...x, type: 'work', status: x.publication }))].filter(x => x.ownerId === user.id) });
      const body = await readJson(request, 100000); revision(body, current);
      const type = choice(body.type, ['post', 'comment', 'work']);
      const collection = type === 'work' ? 'works' : 'posts';
      const clientId = body.clientId ? text(body.clientId, 128, true) : '';
      const old = body.id ? state[collection].find(x => x.id === body.id && x.ownerId === user.id) : clientId ? state[collection].find(x => x.sourceId === clientId && x.ownerId === user.id) : null;
      if (body.id && !old) missing();
      if (old && (old.status === 'archived' || old.publication === 'archived')) throw new DataError('submission_archived', 409);
      const now = new Date().toISOString(), id = old?.id || `${type}-${randomUUID()}`;
      let item;
      if (request.method === 'DELETE') { if (!old) missing(); item = { ...old, [type === 'work' ? 'publication' : 'status']: 'archived', updatedAt: now }; }
      else if (request.method === 'POST') {
        const title = text(body.title, 160, true), content = text(body.body, 20000, true);
        if (type === 'work') item = { ...work({ id, title, author: user.name || 'Tác giả', format: 'novel', synopsis: content.slice(0, 250), cover: 'rain', tags: [], publication: 'pending', chapters: [{ id: 'chuong-1', title: 'Chương 1', paragraphs: content.split(/\n\s*\n/).filter(Boolean) }] }), ownerId: user.id, createdAt: old?.createdAt || now, updatedAt: now };
        else {
          const target = type === 'comment' ? text(body.target, 160, true) : '';
          if (type === 'comment' && !validTargets(state).includes(target)) throw new DataError('invalid_target', 400);
          item = { id, ownerId: user.id, author: user.name || 'Bạn đọc', title, body: content, topic: text(body.topic || 'reading', 80), kind: type, target, status: 'pending', reviewNote: '', createdAt: old?.createdAt || now, updatedAt: now };
        }
      } else throw new DataError('method_not_allowed', 405);
      if (old) state[collection] = state[collection].map(x => x.id === id ? item : x); else { if (state[collection].length >= 1000) throw new DataError('collection_limit', 413); state[collection].push(item); }
      if (clientId || old?.sourceId) item.sourceId = clientId || old.sourceId;
      audit(state, user, request.method === 'DELETE' ? 'withdraw' : 'submit', collection, id);
      const next = await repo.save(state, current, 'Submit MangaTool content for review');
      return json({ item, revision: next }, old ? 200 : 201);
    } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
  }
  async function reports(request) {
    try {
      assertOrigin(request); const user = await auth(request), repo = repository(), { state, revision: current } = await repo.load();
      const body = await readJson(request, 4000), target = text(body.target, 160, true), reason = text(body.reason, 1000, true);
      if (!validTargets(state).includes(target)) throw new DataError('invalid_target', 400);
      if (state.reports.filter(x => x.ownerId === user.id && x.status === 'open').length >= 10 || state.reports.length >= 1000) throw new DataError('report_limit', 429);
      const item = { id: 'report-' + randomUUID(), target, reason, ownerId: user.id, status: 'open', note: '', createdAt: new Date().toISOString() };
      state.reports.push(item); audit(state, user, 'report', 'reports', item.id);
      await repo.save(state, current, 'Report MangaTool content');
      return json({ ok: true }, 201);
    } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
  }
  return { admin, submissions, reports };
}
function validTargets(state) {
  return [...publishedWorks(state).flatMap(x => [`work/${x.id}`, ...x.chapters.map(c => `chapter/${x.id}/${c.id}`)]), ...state.posts.filter(x => x.status === 'approved' && activeAuthor(state, x.ownerId)).map(x => `post/${x.id}`)];
}
export async function publicContent(action, request, params = {}, repository) {
  try {
    const state = await publicState(repository), works = publishedWorks(state), url = new URL(request.url), q = normalize(url.searchParams.get('q'));
    const selected = works.find(x => x.id === params.workId);
    if (action === 'catalog') return json({ works: works.map(x => publicWork(x, true)) });
    if (action === 'works') return json({ works: works.filter(x => normalize([x.title, x.author, ...x.tags].join(' ')).includes(q)).map(x => publicWork(x)) });
    if (action === 'work') { if (!selected) missing(); return json({ work: publicWork(selected) }); }
    if (action === 'chapter') {
      const index = selected?.chapters.findIndex(x => x.id === params.chapterId) ?? -1; if (index < 0) missing();
      return json({ chapter: { ...selected.chapters[index], workId: selected.id, format: selected.format, previousId: selected.chapters[index - 1]?.id || null, nextId: selected.chapters[index + 1]?.id || null } });
    }
    if (action === 'config') return json({ pages: state.pages.filter(x => x.enabled).sort((a,b) => a.order - b.order), categories: state.categories.filter(x => x.enabled), banners: state.banners.filter(x => x.enabled && works.some(w => w.id === x.workId)), announcements: state.announcements.filter(x => x.enabled) });
    if (action === 'posts') return json({ posts: state.posts.filter(x => x.status === 'approved' && activeAuthor(state, x.ownerId) && (url.searchParams.get('target') ? x.kind === 'comment' && x.target === url.searchParams.get('target') && validTargets(state).includes(x.target) : x.kind === 'post') && normalize(`${x.title} ${x.body} ${x.author}`).includes(q)).map(({ id, title, body, author, topic, kind, target, createdAt, updatedAt }) => ({ id, title, body, author, topic, kind, target, createdAt, updatedAt })) });
    missing();
  } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
}
