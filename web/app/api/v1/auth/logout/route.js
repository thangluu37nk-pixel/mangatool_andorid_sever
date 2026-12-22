import { authHandlers } from '../../../../../lib/server/auth-handlers.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = authHandlers().signOut;
