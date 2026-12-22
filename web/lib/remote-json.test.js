import test from 'node:test';
import assert from 'node:assert/strict';
import { remoteJson } from './remote-json.js';

test('a sleeping proxy HTML page is retried until a JSON read succeeds', async () => {
  let calls = 0;
  const result = await remoteJson('/config', {}, async () => ++calls === 1 ? new Response('<html>Starting</html>', { status: 503 }) : Response.json({ ready: true }), { retryMs: 0 });
  assert.equal(calls, 2);
  assert.equal(result.body.ready, true);
});
test('an acknowledged API configuration error is returned without waking retries', async () => {
  let calls = 0;
  const result = await remoteJson('/data', {}, async () => { calls++; return Response.json({ error: 'storage_not_configured' }, { status: 503 }); });
  assert.equal(calls, 1);
  assert.equal(result.body.error, 'storage_not_configured');
});
test('a write with a lost reply is never sent a second time', async () => {
  let calls = 0;
  await assert.rejects(remoteJson('/data', { method: 'PUT' }, async () => { calls++; throw new TypeError('lost response'); }));
  assert.equal(calls, 1);
});
test('an expired session is returned immediately without a retry', async () => {
  let calls = 0;
  const result = await remoteJson('/data', {}, async () => { calls++; return Response.json({ error: 'invalid_session' }, { status: 401 }); });
  assert.equal(calls, 1);
  assert.equal(result.response.status, 401);
});
