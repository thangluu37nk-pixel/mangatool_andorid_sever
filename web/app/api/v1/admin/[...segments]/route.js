import { controlHandlers } from '../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';
async function handle(request, { params }) { return controlHandlers().admin(request, (await params).segments); }
export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
