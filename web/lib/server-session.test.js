import test from 'node:test';
import assert from 'node:assert/strict';
import { accountState, connectAccount, disconnectAccount, localDocument, syncAccount, updateLibrary } from '../app/ui/local-store.js';
import { accountHandlers } from './server/account-handlers.js';
import { DataError } from './server/github-data.js';

test('guest persists locally, existing account loads server data, new account uploads guest, account writes stay off disk', async () => {
  const disk = new Map();
  globalThis.window = { localStorage: { getItem: key => disk.get(key) || null, setItem: (key, value) => disk.set(key, value) } };
  const accounts = new Map([['one', { data: { name: 'From server A' }, sha: '1' }]]);
  let revision = 1, online = true;
  const repository = {
    async read(id) { return structuredClone(accounts.get(id) || { data: {}, sha: null }); },
    async initialize(id, data) { if (accounts.has(id)) return { ...await this.read(id), created: false }; const result = { data, sha: String(++revision) }; accounts.set(id, structuredClone(result)); return { ...result, created: true }; },
    async write(id, data, sha) { if (accounts.get(id)?.sha !== sha) return null; const result = { data, sha: String(++revision) }; accounts.set(id, structuredClone(result)); return result; },
  };
  const handlers = accountHandlers({ authenticate: async request => {
    const id = request.headers.get('authorization')?.slice(7);
    if (!['one', 'two'].includes(id)) throw new DataError('authentication_required', 401);
    return { id, name: id, provider: 'google.com' };
  }, repository: () => repository });
  const fetcher = async (url, options) => {
    if (!online) throw Error('offline');
    return handlers[options.method](new Request('http://localhost' + url, options));
  };
  async function until(predicate) { for (let i = 0; i < 40; i++) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); } assert.fail('Automatic save did not finish'); }
  try {
    updateLibrary('name', 'Guest on this device');
    assert.equal(JSON.parse(disk.get('mangatool')).name, 'Guest on this device');
    assert.equal(await connectAccount(async () => 'one', fetcher), true);
    assert.equal(localDocument().name, 'From server A');
    updateLibrary('name', 'Saved automatically');
    await until(() => accounts.get('one').data.name === 'Saved automatically' && !accountState().busy);
    assert.equal(accountState().pending, false);
    assert.equal(JSON.parse(disk.get('mangatool')).name, 'Guest on this device');
    online = false;
    updateLibrary('drafts', [{ id: 'draft-a', title: 'Still in RAM', body: 'not acknowledged' }]);
    await until(() => accountState().error === 'offline');
    assert.equal(accountState().pending, true);
    assert.equal(await disconnectAccount(), false);
    online = true;
    await syncAccount();
    assert.equal(accountState().pending, false);
    assert.equal(await disconnectAccount(), true);
    assert.equal(localDocument().name, 'Guest on this device');
    assert.equal(await connectAccount(async () => 'two', fetcher), true);
    assert.equal(localDocument().name, 'Guest on this device');
    assert.equal(accounts.get('two').data.name, 'Guest on this device');
    assert.equal(localDocument()['draft/draft-a'], undefined);
    assert.deepEqual(JSON.parse(disk.get('mangatool')), {});
    await disconnectAccount();
    assert.deepEqual(localDocument(), {});
    assert.equal(await connectAccount(async () => 'one', fetcher), true);
    assert.equal(localDocument()['draft/draft-a'].title, 'Still in RAM');
    assert.equal([...disk.values()].some(value => value.includes('Still in RAM')), false);
  } finally { online = true; await disconnectAccount(); delete globalThis.window; }
});
