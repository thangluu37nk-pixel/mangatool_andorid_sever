import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionService, GitHubSessionRepository, verifySocialCredential, cookieName, publicAuthConfig } from './server/social-auth.js';
import { authHandlers } from './server/auth-handlers.js';
import { DataError } from './server/github-data.js';

function fixture() {
  const files = new Map(); let version = 0;
  const fetcher = async (url, options = {}) => {
    if (!url.includes('/contents/')) return Response.json({ private: true });
    const key = new URL(url).pathname, old = files.get(key);
    if (options.method === 'PUT') {
      if (old) return new Response('{}', { status: 409 });
      const payload = JSON.parse(options.body);
      files.set(key, { sha: String(++version), value: JSON.parse(Buffer.from(payload.content, 'base64').toString()) });
      return Response.json({ ok: true });
    }
    if (options.method === 'DELETE') {
      if (!old) return new Response('{}', { status: 404 });
      if (JSON.parse(options.body).sha !== old.sha) return new Response('{}', { status: 409 });
      files.delete(key); return Response.json({ ok: true });
    }
    return old ? Response.json({ sha: old.sha, encoding: 'base64', content: Buffer.from(JSON.stringify(old.value)).toString('base64') }) : new Response('{}', { status: 404 });
  };
  const store = () => new GitHubSessionRepository({ owner: 'owner', repo: 'private', token: 'synthetic' }, fetcher);
  const user = { id: 'google_' + 'a'.repeat(64), name: 'Reader', provider: 'google.com' };
  let now = Date.now();
  const make = () => createSessionService({ store: store(), verify: async (provider, credential) => {
    if (credential !== 'provider-verified-token') throw new DataError('invalid_session', 401);
    return user;
  }, now: () => now });
  return { files, user, make, advance(ms) { now += ms; } };
}
const request = (path, options = {}) => new Request('http://localhost/api/v1/auth/' + path, options);
test('server sessions survive process recreation and remain scoped to one verified identity', async () => {
  const f = fixture(), login = await f.make().signIn('google', 'provider-verified-token');
  const serialized = JSON.stringify([...f.files]);
  assert.ok(!serialized.includes(login.token));
  assert.equal((await f.make().authenticate(request('session', { headers: { Authorization: 'Bearer ' + login.token } }))).id, f.user.id);
  assert.equal((await f.make().authenticate(request('session', { headers: { Cookie: `${cookieName}=${login.token}` } }))).id, f.user.id);
  await assert.rejects(f.make().signIn('google', 'invalid-provider-token'), /invalid_session/);
});
test('logout revokes only that device session and expired sessions cannot restore data', async () => {
  const f = fixture(), one = await f.make().signIn('google', 'provider-verified-token'), two = await f.make().signIn('google', 'provider-verified-token');
  const authenticated = token => request('session', { headers: { Authorization: 'Bearer ' + token } });
  await f.make().signOut(authenticated(one.token));
  await assert.rejects(f.make().authenticate(authenticated(one.token)), /invalid_session/);
  assert.equal((await f.make().authenticate(authenticated(two.token))).id, f.user.id);
  f.advance(31 * 24 * 60 * 60 * 1000);
  await assert.rejects(f.make().authenticate(authenticated(two.token)), /invalid_session/);
});
test('web login uses an HttpOnly cookie, Android receives a bearer token, cross-origin login is rejected', async () => {
  const f = fixture(), handlers = authHandlers(f.make);
  const loginRequest = (channel, headers = {}) => request('login', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ channel, provider: 'google', credential: 'provider-verified-token', userId: 'not-trusted' }) });
  const web = await handlers.signIn(loginRequest('web'));
  assert.equal(web.status, 200); assert.match(web.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  assert.equal((await web.json()).token, undefined);
  const native = await handlers.signIn(loginRequest('android'));
  assert.equal(native.headers.get('set-cookie'), null); assert.match((await native.json()).token, /^mt1_/);
  assert.equal((await handlers.signIn(loginRequest('web', { Origin: 'https://unrelated.example' }))).status, 403);
  assert.equal((await handlers.signIn(request('login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ channel: 'web', credential: 'a'.repeat(17000) }) }))).status, 413);
});
test('public config exposes provider IDs and readiness without server secrets or Firebase config', () => {
  const old = { ...process.env };
  try {
    process.env.FACEBOOK_APP_SECRET = 'private-meta-secret'; process.env.GITHUB_DATA_TOKEN = 'private-storage-token';
    const json = JSON.stringify(publicAuthConfig());
    assert.ok(!json.includes('private-meta-secret') && !json.includes('private-storage-token') && !json.includes('firebase'));
    assert.equal(publicAuthConfig().authMode, 'direct');
  } finally { process.env = old; }
});
test('Google verification delegates the token and configured audience to the official library', async () => {
  const before = process.env.GOOGLE_WEB_CLIENT_ID; process.env.GOOGLE_WEB_CLIENT_ID = 'web-client';
  try {
    const user = await verifySocialCredential('google', 'provider-token', { googleClient: { verifyIdToken: async args => {
      assert.deepEqual(args, { idToken: 'provider-token', audience: 'web-client' });
      return { getPayload: () => ({ sub: 'subject-one', name: 'A' }) };
    } } });
    assert.match(user.id, /^google_[a-f0-9]{64}$/);
    await assert.rejects(verifySocialCredential('google', 'bad-token', { googleClient: { verifyIdToken: async () => { throw Error('Rejected by provider library'); } } }), /invalid_session/);
  } finally { if (before === undefined) delete process.env.GOOGLE_WEB_CLIENT_ID; else process.env.GOOGLE_WEB_CLIENT_ID = before; }
});
test('Facebook requires a current USER token for this app and a matching profile ID', async () => {
  const old = { ...process.env }; process.env.FACEBOOK_APP_ID = 'app-one'; process.env.FACEBOOK_APP_SECRET = 'synthetic-secret';
  let appId = 'app-one', profileId = 'reader', expiry = 2000000000;
  const fetcher = async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.ok(!url.includes('synthetic-secret'));
    return Response.json(url.includes('debug_token') ? { data: { is_valid: true, app_id: appId, type: 'USER', user_id: 'reader', expires_at: expiry } } : { id: profileId, name: 'Reader' });
  };
  const options = { fetcher, now: () => 1000000000000 };
  try {
    const user = await verifySocialCredential('facebook', 'provider-token', options); assert.match(user.id, /^facebook_/);
    appId = 'another-app'; await assert.rejects(verifySocialCredential('facebook', 'provider-token', options), /invalid_session/);
    appId = 'app-one'; profileId = 'another-reader'; await assert.rejects(verifySocialCredential('facebook', 'provider-token', options), /invalid_session/);
    profileId = 'reader'; expiry = 1; await assert.rejects(verifySocialCredential('facebook', 'provider-token', options), /invalid_session/);
  } finally { process.env = old; }
});
