import { DataError, validateData } from './github-data.js';
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization, Cookie' };
function json(data, status = 200) { return Response.json(data, { status, headers }); }
export function accountHandlers({ authenticate, repository }) {
  function handle(action) {
    return async request => {
      try {
        const user = await authenticate(request);
        // The path is selected exclusively from the server-verified session.
        const store = repository();
        if (action === 'read') return json({ user, ...await store.read(user.id) });
        const raw = await request.text();
        if (Buffer.byteLength(raw) > 900000) throw new DataError('document_too_large', 413);
        let body;
        try { body = JSON.parse(raw); } catch { throw new DataError('invalid_document', 400); }
        validateData(body.data, user.id);
        if (action === 'initialize') {
          const result = await store.initialize(user.id, body.data);
          return json({ user, ...result }, result.created ? 201 : 200);
        }
        if (typeof body.sha !== 'string' || !body.sha) throw new DataError('revision_required', 400);
        const result = await store.write(user.id, body.data, body.sha);
        if (!result) return json({ error: 'concurrent_changes' }, 409);
        return json({ user, ...result });
      } catch (error) { return json({ error: error instanceof DataError ? error.message : 'server_unavailable' }, error instanceof DataError ? error.status : 503); }
    };
  }
  return { GET: handle('read'), POST: handle('initialize'), PUT: handle('write') };
}
