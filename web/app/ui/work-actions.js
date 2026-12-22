"use client";
import Link from "next/link";
import { useLibrary } from "./local-store.js";

export default function WorkActions({ work }) {
  const [data, update] = useLibrary();
  const savedChapter = work.chapters.find((chapter) => chapter.id === data[`progress/${work.id}`]);
  const chapter = savedChapter || work.chapters[0];
  return <div className="actions">
    {chapter && <Link className="hero-cta" href={`/works/${work.id}/${chapter.id}`}>{savedChapter ? "Đọc tiếp" : "Bắt đầu đọc"} →</Link>}
    <button className="secondary" aria-pressed={Boolean(data[`saved/${work.id}`])} onClick={() => update(`saved/${work.id}`, !data[`saved/${work.id}`])}>{data[`saved/${work.id}`] ? "✓ Đã lưu" : "+ Lưu truyện"}</button>
    <button className="secondary" aria-pressed={Boolean(data[`author/${work.author}`])} onClick={() => update(`author/${work.author}`, !data[`author/${work.author}`])}>{data[`author/${work.author}`] ? "Đang theo dõi tác giả" : "Theo dõi tác giả"}</button>
  </div>;
}
