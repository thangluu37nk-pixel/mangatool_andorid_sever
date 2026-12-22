import { publicContent } from '../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { workId } = await params;
  return publicContent('work', _request, { workId });
}
