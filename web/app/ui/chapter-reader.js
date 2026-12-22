"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { libraryValue, useLibrary } from "./local-store.js";
export default function ChapterReader({ work, chapter }) {
  const [data, update] = useLibrary();
  const [revealed, setRevealed] = useState(1);
  const size = data.fontSize || 20;
  const dark = data.paper === 2;
  useEffect(() => {
    update(`progress/${work.id}`, chapter.id);
    setRevealed(libraryValue(`chat/${work.id}/${chapter.id}`, 1));
    // Reading state lives in RAM and is sent automatically to the authenticated server document.
    const key = `offset/${work.id}/${chapter.id}`;
    const fractionKey = `fraction/${work.id}/${chapter.id}`;
    const fraction = libraryValue(fractionKey, null);
    const restore = () => requestAnimationFrame(() => window.scrollTo(0, fraction === null ? libraryValue(key, 0) : fraction / 10000 * Math.max(0, document.documentElement.scrollHeight - innerHeight)));
    restore(); window.addEventListener('load', restore, { once: true });
    let timer;
    const persist = () => { update(key, window.scrollY); const max = document.documentElement.scrollHeight - innerHeight; if (max > 0) update(fractionKey, Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * 10000)); };
    const save = () => { clearTimeout(timer); timer = setTimeout(persist, 120); };
    const flush = () => { clearTimeout(timer); persist(); };
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("scroll", save); window.removeEventListener("pagehide", flush); window.removeEventListener('load', restore); clearTimeout(timer); };
    // Re-register only when the actual chapter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.id, chapter.id]);
  return <>
    <div className="reader-tools"><label>Cỡ chữ<select value={size} onChange={(event) => update("fontSize", Number(event.target.value))}>{[16, 18, 20, 24, 28].map((value) => <option key={value}>{value}</option>)}</select></label><button className="secondary" onClick={() => update("paper", dark ? 0 : 2)} aria-pressed={dark}>{dark ? "Chế độ sáng" : "Ban đêm"}</button></div>
    <div className="reading-area" style={{ "--read-size": `${size}px`, "--read-bg": dark ? "#1b232a" : "#f7f1e5", "--read-fg": dark ? "#e4e8e4" : "#222d3b" }}>
      {chapter.images?.map((image, index) => <img className="comic-page" src={`/art/${image}.png`} alt={`${chapter.title}, trang ${index + 1}`} key={`${image}/${index}`} />)}
      {chapter.captions?.map((text, index) => <p className="prose" key={index}>{text}</p>)}
      {chapter.paragraphs?.map((text, index) => <p className="prose" key={index}>{text}</p>)}
      {chapter.messages?.slice(0, revealed).map((message, index) => <p className="bubble" key={index}><strong>{message.speaker}</strong>{message.text}</p>)}
      {chapter.messages && revealed < chapter.messages.length && <button onClick={() => { setRevealed(revealed + 1); update(`chat/${work.id}/${chapter.id}`, revealed + 1); }}>Chạm để đọc tiếp</button>}
    </div>
    <nav className="chapter-nav" aria-label="Điều hướng chương">{chapter.previousId && <Link href={`/works/${work.id}/${chapter.previousId}`}>← Chương trước</Link>}{chapter.nextId && <Link href={`/works/${work.id}/${chapter.nextId}`}>Chương sau →</Link>}</nav>
  </>;
}
