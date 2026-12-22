import { OAuth2Client } from 'google-auth-library';
import { createHash, randomBytes } from 'node:crypto';
import { DataError, GitHubDataRepository } from './github-data.js';
import { accountAccess } from './control-store.js';
import { verifyDemo } from './demo-auth.js';

const google = new OAuth2Client();
const lifetime = 30 * 24 * 60 * 60 * 1000;
const tokenPattern = /^mt1_[A-Za-z0-9_-]{43}$/;
export const cookieName = process.env.NODE_ENV === 'production' ? '__Host-mangatool_session' : 'mangatool_session';
const digest = value => createHash('sha256').update(value).digest('hex');
const storageConfig = () => ({ owner: process.env.GITHUB_DATA_OWNER, repo: process.env.GITHUB_DATA_REPO, token: process.env.GITHUB_DATA_TOKEN, branch: process.env.GITHUB_DATA_BRANCH || 'main' });
export function publicAuthConfig() {
  const storageReady = Boolean(process.env.GITHUB_DATA_OWNER && process.env.GITHUB_DATA_REPO && process.env.GITHUB_DATA_TOKEN);
  return {
    authMode: 'direct', storageReady,
    googleClientId: process.env.GOOGLE_WEB_CLIENT_ID || '',
    facebook: { appId: process.env.FACEBOOK_APP_ID || '', clientToken: process.env.FACEBOOK_CLIENT_TOKEN || '', version: 'v26.0' },
    providers: {
      google: Boolean(process.env.GOOGLE_WEB_CLIENT_ID),
      facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET && process.env.FACEBOOK_CLIENT_TOKEN),
    },
  };
}
export function assertOrigin(request) {
  const origin = request.headers.get('origin');
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  if ((origin && origin !== expected) || request.headers.get('sec-fetch-site') === 'cross-site') throw new DataError('origin_not_allowed', 403);
}
function identity(provider, subject, name) {
  if (typeof subject !== 'string' || !subject || subject.length > 255) throw new DataError('invalid_session', 401);
  return { id: `${provider}_${digest(subject)}`, name: typeof name === 'string' ? name.slice(0, 160) : '', provider: provider + '.com' };
}
export async function verifySocialCredential(provider, credential, { googleClient = google, fetcher = fetch, now = Date.now } = {}) {
  if (typeof credential !== 'string' || !credential || credential.length > 12000) throw new DataError('invalid_session', 401);
  if (provider === 'local') return verifyDemo(credential);
  if (provider === 'google') {
    if (!process.env.GOOGLE_WEB_CLIENT_ID) throw new DataError('authentication_not_configured');
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_WEB_CLIENT_ID });
      const payload = ticket.getPayload();
      const user = identity('google', payload.sub, payload.name);
      if (payload.email_verified === true && typeof payload.email === 'string') user.verifiedEmail = payload.email.toLowerCase();
      return user;
    } catch { throw new DataError('invalid_session', 401); }
  }
  if (provider !== 'facebook') throw new DataError('unsupported_provider', 400);
  const appId = process.env.FACEBOOK_APP_ID, secret = process.env.FACEBOOK_APP_SECRET;
  if (!appId || !secret) throw new DataError('authentication_not_configured');
  async function graph(path, accessToken) {
    let response;
    try { response = await fetcher(`https://graph.facebook.com/v26.0/${path}`, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Authorization: `Bearer ${accessToken}` } }); }
    catch { throw new DataError('identity_provider_unavailable'); }
    if (!response.ok) throw new DataError(response.status >= 500 ? 'identity_provider_unavailable' : 'invalid_session', response.status >= 500 ? 503 : 401);
    try { return await response.json(); } catch { throw new DataError('identity_provider_unavailable'); }
  }
  const { data } = await graph('debug_token?input_token=' + encodeURIComponent(credential), `${appId}|${secret}`);
  const seconds = Math.floor(now() / 1000);
  if (!data?.is_valid || data.app_id !== appId || data.type !== 'USER' || !data.user_id || !data.expires_at || data.expires_at <= seconds || (data.data_access_expires_at && data.data_access_expires_at <= seconds)) throw new DataError('invalid_session', 401);
  const profile = await graph('me?fields=id,name', credential);
  if (profile.id !== data.user_id) throw new DataError('invalid_session', 401);
  return identity('facebook', profile.id, profile.name);
}

// Session tokens are random bearer credentials. Only their hashes are stored.
// GitHub persistence keeps sessions valid across Render restarts and spin-downs.
export class GitHubSessionRepository extends GitHubDataRepository {
  sessionEndpoint(key) {
    if (!/^[a-f0-9]{64}$/.test(key)) throw new DataError('invalid_session', 401);
    return `${this.origin}/contents/auth/sessions/${key}.json`;
  }
  async get(key) {
    await this.privateRepository();
    const response = await this.request(`${this.sessionEndpoint(key)}?ref=${encodeURIComponent(this.branch)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new DataError('storage_unavailable');
    try {
      const file = await response.json();
      if (file.encoding !== 'base64' || typeof file.sha !== 'string') throw Error();
      return { record: JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')), sha: file.sha };
    } catch { throw new DataError('invalid_stored_session'); }
  }
  async create(key, record) {
    await this.privateRepository();
    const response = await this.request(this.sessionEndpoint(key), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ branch: this.branch, message: 'Create MangaTool session', content: Buffer.from(JSON.stringify(record)).toString('base64') }) });
    if (!response.ok) throw new DataError('storage_write_failed');
  }
  async revoke(key) {
    const file = await this.get(key);
    if (!file) return;
    const response = await this.request(this.sessionEndpoint(key), { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ branch: this.branch, message: 'Revoke MangaTool session', sha: file.sha }) });
    if (!response.ok && response.status !== 404) throw new DataError('storage_write_failed');
  }
}
export function sessionToken(request) {
  const header = request.headers.get('authorization');
  if (header) return header.startsWith('Bearer ') ? header.slice(7) : '';
  return (request.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || '';
}
export function sessionCookie(token = '', maxAge = 0) {
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}
export function createSessionService({ store, verify = verifySocialCredential, now = Date.now, authorizeUser = async user => user }) {
  return {
    async signIn(provider, credential) {
      const user = await authorizeUser(await verify(provider, credential), true);
      const token = 'mt1_' + randomBytes(32).toString('base64url');
      const expiresAt = now() + lifetime;
      await store.create(digest(token), { schemaVersion: 1, user, expiresAt });
      return { user, token, expiresAt };
    },
    async authenticate(request) {
      assertOrigin(request);
      const token = sessionToken(request);
      if (!token) throw new DataError('authentication_required', 401);
      if (!tokenPattern.test(token)) throw new DataError('invalid_session', 401);
      const file = await store.get(digest(token));
      const record = file?.record, user = record?.user;
      if (record?.schemaVersion !== 1 || !Number.isSafeInteger(record.expiresAt) || record.expiresAt <= now() || !user || !/^(google|facebook|local)_[a-f0-9]{64}$/.test(user.id) || !['google.com', 'facebook.com', 'local'].includes(user.provider) || !user.id.startsWith(user.provider.split('.')[0] + '_')) throw new DataError('invalid_session', 401);
      return authorizeUser({ id: user.id, name: typeof user.name === 'string' ? user.name.slice(0, 160) : '', provider: user.provider, ...(typeof user.verifiedEmail === 'string' ? { verifiedEmail: user.verifiedEmail } : {}) });
    },
    async signOut(request) {
      assertOrigin(request);
      const token = sessionToken(request);
      if (tokenPattern.test(token)) await store.revoke(digest(token));
    },
  };
}
export function configuredAuth() {
  // Delay constructing the repository until a credential actually needs it.
  let repository;
  const store = { create: (...args) => (repository ||= new GitHubSessionRepository(storageConfig())).create(...args), get: (...args) => (repository ||= new GitHubSessionRepository(storageConfig())).get(...args), revoke: (...args) => (repository ||= new GitHubSessionRepository(storageConfig())).revoke(...args) };
  return createSessionService({ store, authorizeUser: accountAccess });
}
export const authenticate = request => configuredAuth().authenticate(request);
