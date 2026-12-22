import Link from "next/link";
import { notFound } from "next/navigation";
import { getChapter, getWork } from "../../../../lib/catalog.js";
import ChapterReader from "../../../ui/chapter-reader.js";
export default async function ChapterPage({ params }) {
  const { workId, chapterId } = await params;
  const chapter = getChapter(workId, chapterId);
  if (!chapter) notFound();
  return <article className="reader"><Link className="back-link" href={`/works/${workId}`}>← {getWork(workId).title}</Link><h1>{chapter.title}</h1><ChapterReader key={`${workId}/${chapterId}`} work={getWork(workId)} chapter={chapter} /></article>;
}
