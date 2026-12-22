import { DataError } from './github-data.js';
import { assertOrigin, configuredAuth, sessionCookie } from './social-auth.js';
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization, Cookie', 'X-Content-Type-Options': 'nosniff' };
const json = (body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...headers, ...extra } });
async function readBody(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new DataError('invalid_request', 415);
  const reader = request.body?.getReader();
  if (!reader) throw new DataError('invalid_request', 400);
  let size = 0; const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > 16000) { await reader.cancel(); throw new DataError('request_too_large', 413); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) { if (error instanceof DataError) throw error; throw new DataError('invalid_request', 400); }
}
export function authHandlers(service = configuredAuth) {
  const handle = action => async request => {
    try {
      assertOrigin(request);
      const auth = service();
      if (action === 'session') return json({ user: await auth.authenticate(request) });
      if (action === 'logout') { await auth.signOut(request); return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie() }); }
      const body = await readBody(request);
      if (!['android', 'web'].includes(body.channel)) throw new DataError('invalid_request', 400);
      const session = await auth.signIn(body.provider, body.credential);
      if (body.channel === 'android') return json(session);
      return json({ user: session.user, expiresAt: session.expiresAt }, 200, { 'Set-Cookie': sessionCookie(session.token, Math.floor((session.expiresAt - Date.now()) / 1000)) });
    } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
  };
  return { signIn: handle('login'), session: handle('session'), signOut: handle('logout') };
}
