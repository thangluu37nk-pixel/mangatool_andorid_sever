import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeData, GitHubSync, validateDocument } from './github-sync.js';

function mockGitHub() {
  let data = {}, sha = null, writes = 0, conflictOnce = null;
  const fetcher = async (url, options = {}) => {
    if (url.endsWith('/user')) return Response.json({ id: 123, login: 'reader' });
    if (url.endsWith('/repos/reader/reading')) return Response.json({ private: true, owner: { id: 123 }, permissions: { push: true }, default_branch: 'main' });
    if (options.method !== 'PUT') return sha ? Response.json({ sha, encoding: 'base64', content: Buffer.from(JSON.stringify({ schemaVersion: 1, userId: '123', data })).toString('base64') }) : new Response('{}', { status: 404 });
    const body = JSON.parse(options.body);
    if (conflictOnce) { data = { ...data, ...conflictOnce }; conflictOnce = null; sha = 'sha-race'; return new Response('{}', { status: 409 }); }
    if ((body.sha || null) !== sha) return new Response('{}', { status: 409 });
    data = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8')).data;
    sha = `sha-${++writes}`;
    return Response.json({ content: { sha } });
  };
  return { fetcher, get data() { return structuredClone(data); }, get writes() { return writes; }, race(next) { conflictOnce = next; } };
}
test('two devices restore and merge independent changes without dropping drafts', async () => {
  const server = mockGitHub();
  const a = new GitHubSync('test-a', 'reading', server.fetcher), b = new GitHubSync('test-b', 'reading', server.fetcher);
  await a.connect(); await b.connect();
  const base = (await a.sync({}, () => ({ name: 'Bạn đọc', 'draft/one': { title: 'Bản thảo một' } }), () => assert.fail())).data;
  assert.deepEqual((await b.read()).data, base);
  await a.sync(base, () => ({ ...base, 'saved/story': true }), () => assert.fail());
  const result = await b.sync(base, () => ({ ...base, 'draft/two': { title: 'Bản thảo hai' } }), () => assert.fail());
  assert.equal(result.data['saved/story'], true);
  assert.equal(result.data['draft/one'].title, 'Bản thảo một');
  assert.equal(result.data['draft/two'].title, 'Bản thảo hai');
});
test('same-entry edits conflict and leave the remote file intact', () => {
  const result = mergeData({ 'draft/a': 'old' }, { 'draft/a': 'mine' }, { 'draft/a': 'theirs' });
  assert.deepEqual(result.conflicts, ['draft/a']);
  assert.equal(result.data['draft/a'], 'mine');
});
test('deletions, false values, null and object key order have distinct semantics', () => {
  assert.deepEqual(mergeData({ a: 1 }, {}, { a: 1 }).data, {});
  assert.deepEqual(mergeData({ a: true }, { a: false }, { a: true }).data, { a: false });
  assert.deepEqual(mergeData({}, { a: null }, {}).data, { a: null });
  assert.deepEqual(mergeData({ a: { x: 1, y: 2 } }, { a: { y: 2, x: 1 } }, { a: { x: 3 } }).conflicts, []);
  assert.deepEqual(mergeData({ a: 1 }, {}, { a: 2 }).conflicts, ['a']);
});
test('409 retries a fresh read and preserves a concurrent device edit', async () => {
  const server = mockGitHub(), client = new GitHubSync('test', 'reading', server.fetcher);
  await client.connect(); server.race({ 'saved/other': true });
  const result = await client.sync({}, () => ({ name: 'Tên mới' }), () => assert.fail());
  assert.deepEqual(result.data, { name: 'Tên mới', 'saved/other': true });
});
test('an ambiguous successful PUT is recovered without duplicate writes', async () => {
  const server = mockGitHub(); let fail = true;
  const client = new GitHubSync('test', 'reading', async (url, options) => {
    const response = await server.fetcher(url, options);
    if (options?.method === 'PUT' && fail) { fail = false; throw Error('lost response'); }
    return response;
  });
  await client.connect(); await assert.rejects(client.sync({}, () => ({ name: 'Saved' }), () => assert.fail()));
  const result = await client.sync({}, () => ({ name: 'Saved' }), () => assert.fail());
  assert.equal(result.data.name, 'Saved'); assert.equal(server.writes, 1);
});
test('public repositories, foreign ownership and mismatched documents are rejected', async () => {
  for (const repository of [{ private: false, owner: { id: 123 }, permissions: { push: true } }, { private: true, owner: { id: 456 }, permissions: { push: true } }]) {
    const client = new GitHubSync('test', 'reading', async (url) => Response.json(url.endsWith('/user') ? { id: 123, login: 'reader' } : repository));
    await assert.rejects(client.connect(), /private_owned_repository_required/);
  }
  assert.throws(() => validateDocument({ schemaVersion: 1, userId: '456', data: {} }, '123'));
});
test('a missing remote file requires a choice before deleting cached account data', async () => {
  const server = mockGitHub(), client = new GitHubSync('test', 'reading', server.fetcher);
  await client.connect();
  let conflict;
  const result = await client.sync({ name: 'Cached' }, () => ({ name: 'Cached', 'draft/offline': { title: 'Keep me' } }), value => { conflict = value; });
  assert.equal(result, null);
  assert.deepEqual(conflict.conflicts.sort(), ['draft/offline', 'name']);
  assert.equal(conflict.data['draft/offline'].title, 'Keep me');
  assert.equal(server.writes, 0);
});
