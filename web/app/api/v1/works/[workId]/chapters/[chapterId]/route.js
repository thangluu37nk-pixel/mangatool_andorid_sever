import { publicContent } from '../../../../../../../lib/server/control-handlers.js';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { workId, chapterId } = await params;
  return publicContent('chapter', _request, { workId, chapterId });
}
