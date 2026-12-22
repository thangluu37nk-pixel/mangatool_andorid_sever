import test from 'node:test';
import assert from 'node:assert/strict';
import { controlHandlers, publicContent } from './server/control-handlers.js';
import { initialState, accountAccess } from './server/control-store.js';
import { DataError } from './server/github-data.js';
import { verifyDemo } from './server/demo-auth.js';
import { scryptSync } from 'node:crypto';

function fixture() {
  let state = initialState(), revision = '1';
  const repo = { async load() { return { state: structuredClone(state), revision }; }, async save(next, sha) { if (sha !== revision) throw new DataError('concurrent_changes', 409); state = structuredClone(next); revision = String(Number(revision) + 1); return revision; } };
  const people = { owner: { id: 'google_' + 'a'.repeat(64), name: 'Admin', provider: 'google.com', role: 'admin' }, editor: { id: 'google_' + 'b'.repeat(64), name: 'Editor', provider: 'google.com', role: 'editor' }, reader: { id: 'facebook_' + 'c'.repeat(64), name: 'Reader', provider: 'facebook.com', role: 'reader' } };
  const auth = async request => { const person = people[request.headers.get('authorization')?.slice(7)]; if (!person) throw new DataError('authentication_required', 401); return person; };
  const removed = [];
  const handlers = controlHandlers({ auth, repository: () => repo, personalRepository: () => ({ delete: async id => removed.push(id) }) });
  const req = (method = 'GET', body, who = 'owner', origin) => new Request('http://localhost/api/v1/admin/state', { method, headers: { ...(who ? { Authorization: 'Bearer ' + who } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(origin ? { Origin: origin } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const call = async (segments, method, body, who) => handlers.admin(req(method, body, who), segments.split('/'));
  return { repo, people, handlers, req, call, removed, current: () => ({ state, revision }) };
}
test('administration requires a server-verified role and rejects cross-origin writes', async () => {
  const f = fixture();
  assert.equal((await f.handlers.admin(f.req('GET', null, null), ['state'])).status, 401);
  assert.equal((await f.call('state', 'GET', null, 'reader')).status, 403);
  assert.equal((await f.call('state', 'GET', null, 'editor')).status, 200);
  assert.equal((await f.call('users', 'POST', { revision: '1', item: {} }, 'editor')).status, 403);
  assert.equal((await f.handlers.admin(f.req('POST', { revision: '1', item: {} }, 'owner', 'https://other.test'), ['works'])).status, 403);
});
test('catalog edits, chapter ordering, archive and stale revisions affect the public app API', async () => {
  const f = fixture(), old = f.current().state.works[0];
  const edited = { ...old, title: 'Tên đã sửa', chapters: [...old.chapters].reverse() };
  assert.equal((await f.call(`works/${old.id}`, 'PUT', { revision: '1', item: edited })).status, 200);
  assert.equal((await f.call(`works/${old.id}`, 'PUT', { revision: '1', item: old })).status, 409);
  const request = new Request('http://localhost/api/v1/catalog');
  const catalog = await (await publicContent('catalog', request, {}, f.repo)).json();
  assert.equal(catalog.works[0].title, 'Tên đã sửa'); assert.equal(catalog.works[0].chapters[0].id, old.chapters[1].id);
  assert.equal(catalog.works[0].ownerId, undefined);
  const chapter = await (await publicContent('chapter', request, { workId: old.id, chapterId: old.chapters[1].id }, f.repo)).json();
  assert.equal(chapter.chapter.previousId, null); assert.equal(chapter.chapter.nextId, old.chapters[0].id);
  assert.equal((await f.call(`works/${old.id}`, 'DELETE', { revision: f.current().revision })).status, 200);
  assert.equal((await publicContent('work', request, { workId: old.id }, f.repo)).status, 404);
});
test('user submissions cannot forge approval or ownership and are public only after a review', async () => {
  const f = fixture(), submit = (body, who = 'reader') => f.handlers.submissions(f.req('POST', body, who));
  const sent = await submit({ revision: '1', type: 'post', title: 'Câu chuyện', body: 'Nội dung', status: 'approved', ownerId: f.people.owner.id });
  assert.equal(sent.status, 201); const { item } = await sent.json();
  assert.equal(item.ownerId, f.people.reader.id); assert.equal(item.status, 'pending');
  const request = new Request('http://localhost/api/v1/posts');
  assert.deepEqual((await (await publicContent('posts', request, {}, f.repo)).json()).posts, []);
  assert.equal((await submit({ revision: f.current().revision, id: item.id, type: 'post', title: 'Hijack', body: 'Changed' }, 'editor')).status, 404);
  assert.equal((await f.call(`posts/${item.id}`, 'PUT', { revision: f.current().revision, item: { ...item, status: 'approved' } }, 'editor')).status, 200);
  const visible = (await (await publicContent('posts', request, {}, f.repo)).json()).posts;
  assert.equal(visible.length, 1); assert.equal(visible[0].ownerId, undefined); assert.equal(visible[0].reviewNote, undefined);
  assert.equal((await submit({ revision: f.current().revision, id: item.id, type: 'post', title: 'Bản sửa', body: 'Cần duyệt lại' })).status, 200);
  assert.equal((await (await publicContent('posts', request, {}, f.repo)).json()).posts.length, 0);
});
test('draft publication needs real content and rejected submissions need an explanation', async () => {
  const f = fixture(), item = { ...f.current().state.works[0], id: 'new-work', chapters: [] };
  assert.equal((await f.call('works', 'POST', { revision: '1', item })).status, 400);
  assert.equal((await f.call('works', 'POST', { revision: '1', item: { ...item, publication: 'draft' } })).status, 201);
  const post = { id: 'post-test', title: 'Post', body: 'Body', status: 'rejected' };
  assert.equal((await f.call('posts', 'POST', { revision: f.current().revision, item: post })).status, 400);
  assert.equal((await f.call('works', 'POST', { revision: f.current().revision })).status, 400);
});
test('invited access binds only to a verified Google email, blocked sessions fail immediately', async () => {
  const f = fixture();
  assert.equal((await f.call('users', 'POST', { revision: '1', item: { name: 'New editor', email: 'editor@example.test', role: 'editor' } })).status, 201);
  const person = { id: 'google_' + 'd'.repeat(64), name: 'Person', provider: 'google.com' };
  const withoutEmail = await accountAccess(person, true, f.repo); assert.equal(withoutEmail.role, 'reader');
  const verified = { ...person, verifiedEmail: 'editor@example.test' };
  // Existing accounts can claim an invite on their next verified login.
  await accountAccess(verified, true, f.repo);
  const state = f.current().state;
  assert.equal(state.users.some(x => x.status === 'invited'), false);
  const record = state.users.find(x => x.id === person.id);
  assert.equal(record.role, 'editor');
  await f.call(`users/${record.id}`, 'PUT', { revision: f.current().revision, item: { ...record, status: 'blocked' } });
  await assert.rejects(accountAccess(verified, false, f.repo), /account_disabled/);
});
test('deleting an account disables access, removes its current private document and hides authored content', async () => {
  const f = fixture(), user = f.people.reader;
  const snapshot = await f.repo.load(); snapshot.state.users.push({ ...user, status: 'active' }); snapshot.state.posts.push({ id: 'post-one', title: 'Post', body: 'B', kind: 'post', ownerId: user.id, status: 'approved' });
  await f.repo.save(snapshot.state, snapshot.revision);
  assert.equal((await f.call(`users/${user.id}`, 'DELETE', { revision: f.current().revision })).status, 200);
  assert.deepEqual(f.removed, [user.id]); assert.equal(f.current().state.users[0].dataErased, true);
  await assert.rejects(accountAccess(user, false, f.repo), /account_disabled/);
  assert.equal((await (await publicContent('posts', new Request('http://localhost'), {}, f.repo)).json()).posts.length, 0);
});
test('page settings, categories, banners and announcements are exposed without user or audit data', async () => {
  const f = fixture();
  const original = f.current().state.pages.find(x => x.id === 'community');
  assert.equal((await f.call('pages/community', 'PUT', { revision: '1', item: { ...original, enabled: false } })).status, 200);
  assert.equal((await f.call('announcements', 'POST', { revision: f.current().revision, item: { id: 'notice-one', title: 'Welcome', body: 'Hello', enabled: true } })).status, 201);
  const result = await (await publicContent('config', new Request('http://localhost'), {}, f.repo)).json();
  assert.equal(result.pages.some(x => x.id === 'community'), false); assert.equal(result.announcements[0].title, 'Welcome');
  assert.equal(result.users, undefined); assert.equal(result.audit, undefined);
});
test('demo credentials are verified with the configured password hash and never returned', async () => {
  const old = { ...process.env };
  try {
    const salt = 'a'.repeat(32), password = 'synthetic-test-password-only';
    process.env.ADMIN_DEMO_USERNAME = 'demo-test'; process.env.ADMIN_DEMO_PASSWORD_HASH = `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
    const user = await verifyDemo(JSON.stringify({ username: 'demo-test', password }));
    assert.equal(user.provider, 'local'); assert.equal(JSON.stringify(user).includes(password), false);
    await assert.rejects(verifyDemo(JSON.stringify({ username: 'demo-test', password: 'wrong' })), /invalid_session/);
  } finally { process.env = old; }
});
