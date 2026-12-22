import { publicContent } from '../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';
export const GET = request => publicContent('config', request);
