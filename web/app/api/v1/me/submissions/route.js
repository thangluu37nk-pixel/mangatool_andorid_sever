import { controlHandlers } from '../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';
const handle = request => controlHandlers().submissions(request);
export { handle as GET, handle as POST, handle as DELETE };
