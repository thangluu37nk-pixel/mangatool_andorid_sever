import test from 'node:test';
import assert from 'node:assert/strict';
import { GitHubDataRepository, DataError } from './server/github-data.js';
import { accountHandlers } from './server/account-handlers.js';
function fixture() {
  const files = new Map(); let sequence = 0, isPrivate = true;
  const fetcher = async (url, options = {}) => {
    if (!url.includes('/contents/')) return Response.json({ private: isPrivate });
    const path = new URL(url).pathname, previous = files.get(path);
    if (options.method !== 'PUT') return previous ? Response.json({ sha: previous.sha, encoding: 'base64', content: Buffer.from(JSON.stringify(previous.document)).toString('base64') }) : new Response('{}', { status: 404 });
    const body = JSON.parse(options.body);
    if ((body.sha || null) !== (previous?.sha || null)) return new Response('{}', { status: 409 });
    const next = { sha: 'sha-' + ++sequence, document: JSON.parse(Buffer.from(body.content, 'base64').toString()) };
    files.set(path, next); return Response.json({ content: { sha: next.sha } });
  };
  const repo = new GitHubDataRepository({ owner: 'owner', repo: 'private-data', token: 'synthetic-server-token' }, fetcher);
  return { repo, files, publish() { isPrivate = false; } };
}
test('first account creation uploads guest data and later logins return the server document', async () => {
  const { repo } = fixture();
  const created = await repo.initialize('firebase_uid', { name: 'Khách', 'saved/book': true });
  assert.equal(created.created, true);
  const existing = await repo.initialize('firebase_uid', { name: 'Other device guest' });
  assert.equal(existing.created, false);
  assert.deepEqual(existing.data, created.data);
});
test('two first logins cannot overwrite each other when account creation races', async () => {
  const { repo } = fixture();
  const results = await Promise.all([repo.initialize('uid', { name: 'A' }), repo.initialize('uid', { name: 'B' })]);
  assert.equal(results.filter(result => result.created).length, 1);
  assert.deepEqual(results[0].data, results[1].data);
});
test('private repo is mandatory and the stored document must belong to the verified UID', async () => {
  const { repo, files, publish } = fixture();
  await repo.initialize('one', { name: 'One' });
  const record = [...files.values()][0];
  record.document.userId = 'two';
  await assert.rejects(repo.read('one'), /invalid_stored_document/);
  publish(); await assert.rejects(repo.read('one'), /private_repository_required/);
});
test('API derives UID from authentication and rejects stale revisions and unauthenticated requests', async () => {
  const { repo } = fixture();
  const handlers = accountHandlers({ authenticate: async request => {
    if (request.headers.get('authorization') !== 'Bearer session-one') throw new DataError('authentication_required', 401);
    return { id: 'one', name: 'One', provider: 'facebook.com' };
  }, repository: () => repo });
  function request(method, body, authorized = true) { return new Request('http://localhost/api/v1/me/data', { method, headers: { ...(authorized ? { Authorization: 'Bearer session-one' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); }
  assert.equal((await handlers.GET(request('GET', null, false))).status, 401);
  const response = await handlers.POST(request('POST', { userId: 'attacker-selected-other-user', data: { name: 'Mine' } }));
  assert.equal(response.status, 201);
  const saved = await response.json();
  assert.equal(saved.user.id, 'one');
  assert.equal((await repo.read('attacker-selected-other-user')).sha, null);
  const write = await handlers.PUT(request('PUT', { sha: saved.sha, data: { name: 'Updated' } }));
  assert.equal(write.status, 200);
  assert.equal((await handlers.PUT(request('PUT', { sha: saved.sha, data: { name: 'Stale' } }))).status, 409);
  assert.equal((await repo.read('one')).data.name, 'Updated');
  assert.match(write.headers.get('Cache-Control'), /no-store/);
});
