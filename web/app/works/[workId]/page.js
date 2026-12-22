import Link from "next/link";
import { notFound } from "next/navigation";
import { getWork } from "../../../lib/catalog.js";
import WorkActions from "../../ui/work-actions.js";
export default async function WorkPage({ params }) {
  const { workId } = await params;
  const work = getWork(workId);
  if (!work) notFound();
  return <article className="reader"><Link className="back-link" href="/">← Danh mục</Link><div className="detail-head"><div className="cover"><img src={`/art/${work.cover}.png`} alt={`Bìa ${work.title}`} /></div><div><p className="eyebrow">{{ comic: "TRUYỆN TRANH", novel: "TIỂU THUYẾT", chat: "TRUYỆN CHAT" }[work.format]}</p><h1>{work.title}</h1><p className="muted">{work.author}</p><p className="eyebrow">{work.status === "complete" ? "Hoàn thành" : "Đang cập nhật"}</p></div></div><div className="stats"><span>★ {work.rating}</span><span>{work.reads.toLocaleString("vi")} lượt đọc</span><span>{work.chapters.length} chương</span></div><p className="eyebrow">{work.tags.join(" · ")}</p><p>{work.synopsis}</p><WorkActions work={work} /><h2>Danh sách chương</h2><ol className="chapters">{work.chapters.map((chapter) => <li key={chapter.id}><Link href={`/works/${workId}/${chapter.id}`}>{chapter.title}</Link></li>)}</ol></article>;
}
