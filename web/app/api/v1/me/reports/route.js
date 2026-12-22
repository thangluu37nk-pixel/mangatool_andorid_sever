import { controlHandlers } from '../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';
export const POST = request => controlHandlers().reports(request);
