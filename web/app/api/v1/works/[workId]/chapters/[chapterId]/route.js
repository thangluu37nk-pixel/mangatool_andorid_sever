import { getChapter } from "../../../../../../../lib/catalog.js";

export async function GET(_request, { params }) {
  const { workId, chapterId } = await params;
  const chapter = getChapter(workId, chapterId);
  return chapter
    ? Response.json({ chapter })
    : Response.json({ error: "chapter_not_found" }, { status: 404 });
}
