import { configuredAuth, sessionCookie, assertOrigin } from '../../../../../lib/server/social-auth.js';
import { readJson } from '../../../../../lib/server/control-validation.js';
import { DataError } from '../../../../../lib/server/github-data.js';
export const dynamic = 'force-dynamic';
export async function POST(request) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
  try {
    assertOrigin(request); const body = await readJson(request, 4000);
    const result = await configuredAuth().signIn('local', JSON.stringify({ username: body.username, password: body.password }));
    return Response.json({ user: result.user }, { headers: { ...headers, 'Set-Cookie': sessionCookie(result.token, Math.floor((result.expiresAt - Date.now()) / 1000)) } });
  } catch (error) { return Response.json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, { status: error instanceof DataError ? error.status : 503, headers }); }
}
