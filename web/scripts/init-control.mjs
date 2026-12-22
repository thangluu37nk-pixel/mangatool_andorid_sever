import { configuredControl } from '../lib/server/control-store.js';
import { configuredRepository } from '../lib/server/github-data.js';
const repo = configuredControl(), snapshot = await repo.load();
if (snapshot.revision) { console.log('Administration document exists; no changes made.'); process.exit(0); }
const response = await repo.request(`${repo.origin}/contents/users?ref=${encodeURIComponent(repo.branch)}`);
if (!response.ok && response.status !== 404) throw Error('Cannot list existing accounts');
const files = response.status === 404 ? [] : await response.json();
if (!Array.isArray(files)) throw Error('Invalid account directory');
for (const file of files) {
  const match = /^(google|facebook)_[a-f0-9]{64}\.json$/.exec(file.name);
  if (!match) continue;
  const id = file.name.slice(0, -5), { data } = await configuredRepository().read(id);
  snapshot.state.users.push({ id, name: typeof data.name === 'string' && data.name.trim() ? data.name.slice(0, 160) : 'Bạn đọc', provider: match[1] + '.com', email: '', role: 'reader', status: 'active', imported: true, createdAt: new Date().toISOString() });
}
await repo.save(snapshot.state, null, 'Initialize MangaTool administration and import account directory');
console.log(`Administration initialized with ${snapshot.state.works.length} works and ${snapshot.state.users.length} existing profiles. No personal document changed.`);
