import { publicAuthConfig } from '../../../../../lib/server/firebase-auth.js';
export const dynamic = 'force-dynamic';
export function GET() { return Response.json(publicAuthConfig(), { headers: { 'Cache-Control': 'no-store' } }); }
