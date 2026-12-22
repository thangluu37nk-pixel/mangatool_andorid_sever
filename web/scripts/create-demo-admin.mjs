import { randomBytes, scryptSync } from 'node:crypto';
import { readFile, writeFile, chmod, mkdir } from 'node:fs/promises';
const envFile = new URL('../.env.local', import.meta.url);
const credentials = new URL('../../output/admin-demo-credentials.txt', import.meta.url);
let env = await readFile(envFile, 'utf8').catch(() => '');
if (env.includes('ADMIN_DEMO_PASSWORD_HASH=') && !process.argv.includes('--rotate')) {
  console.log('Demo already configured; use --rotate only when replacing its password.');
  process.exit(0);
}
const username = 'demo.admin', password = randomBytes(18).toString('base64url'), salt = randomBytes(16).toString('hex');
const values = { ADMIN_DEMO_USERNAME: username, ADMIN_DEMO_PASSWORD_HASH: `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}` };
for (const [key, value] of Object.entries(values)) {
  const line = `${key}=${value}`;
  env = new RegExp(`^${key}=.*$`, 'm').test(env) ? env.replace(new RegExp(`^${key}=.*$`, 'm'), line) : env.trimEnd() + '\n' + line + '\n';
}
await writeFile(envFile, env, { mode: 0o600 }); await chmod(envFile, 0o600);
await mkdir(new URL('../../output/', import.meta.url), { recursive: true });
await writeFile(credentials, `MangaTool administrator demo\n\nURL: https://mangatool-api-free.onrender.com\nUsername: ${username}\nPassword: ${password}\n\nPrivate local file. Do not commit to GitHub.\n`, { mode: 0o600 }); await chmod(credentials, 0o600);
console.log('Demo hash saved in .env.local. Login details saved in output/admin-demo-credentials.txt. No secret printed.');
