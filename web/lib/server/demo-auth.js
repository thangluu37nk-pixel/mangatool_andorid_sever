import { scrypt as derive, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { DataError } from './github-data.js';
const scrypt = promisify(derive);
const attempts = new Map();
export const demoId = () => 'local_' + createHash('sha256').update(process.env.ADMIN_DEMO_USERNAME || '').digest('hex');
export async function verifyDemo(credential) {
  const username = process.env.ADMIN_DEMO_USERNAME, encoded = process.env.ADMIN_DEMO_PASSWORD_HASH;
  if (!username || !encoded) throw new DataError('demo_not_configured', 503);
  let input; try { input = JSON.parse(credential); } catch { throw new DataError('invalid_session', 401); }
  const [scheme, salt, hex] = encoded.split(':');
  if (scheme !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hex)) throw new DataError('demo_not_configured');
  if (typeof input.password !== 'string' || input.password.length > 256 || typeof input.username !== 'string') throw new DataError('invalid_session', 401);
  const now = Date.now(), bucket = attempts.get(username);
  if (bucket && bucket.until > now && bucket.count >= 10) throw new DataError('too_many_attempts', 429);
  attempts.set(username, { until: bucket?.until > now ? bucket.until : now + 15 * 60 * 1000, count: bucket?.until > now ? bucket.count + 1 : 1 });
  const actual = await scrypt(input.password, salt, 64);
  if (!timingSafeEqual(Buffer.from(hex, 'hex'), actual) || input.username !== username) throw new DataError('invalid_session', 401);
  attempts.delete(username);
  return { id: demoId(), name: 'Quản trị demo', provider: 'local' };
}
