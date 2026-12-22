"use client";
import { useState } from "react";
import Link from "next/link";
import DraftsPanel from "./drafts-panel.js";
import AccountPanel from "./account-panel.js";
import { useLibrary } from "./local-store.js";

const types = { comic: "Truyện tranh", novel: "Tiểu thuyết", chat: "Truyện chat" };
const tabs = [["home", "Khám phá", "◈"], ["genres", "Thể loại", "▦"], ["following", "Theo dõi", "♡"], ["community", "Cộng đồng", "☷"], ["profile", "Cá nhân", "○"]];
function normalize(value) { return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replaceAll("đ", "d"); }
function Book({ work }) {
  return <Link className="book" href={`/works/${work.id}`}><div className="cover"><img src={`/art/${work.cover}.png`} alt="" /><span>{types[work.format]}</span></div><h3>{work.title}</h3><p>{work.author}</p></Link>;
}
export default function CatalogApp({ works, initialQuery, initialTab }) {
  const [tab, setTab] = useState(tabs.some(([id]) => id === initialTab) ? initialTab : "home");
  const [query, setQuery] = useState(initialQuery);
  const [format, setFormat] = useState("all");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("reads");
  const [unread, setUnread] = useState(false);
  const [status, setStatus] = useState("");
  const [shelf, setShelf] = useState("history");
  const [data, update] = useLibrary();
  const [editing, setEditing] = useState(false);
  const [topic, setTopic] = useState("");
  const followed = works.filter((work) => data[`author/${work.author}`]);
  let visible = works.filter((work) => (format === "all" || format === work.format) && (!tag || work.tags.includes(tag)) && (!status || work.status === status) && (!unread || !data[`progress/${work.id}`]) && normalize(`${work.title} ${work.author} ${work.tags.join(" ")}`).includes(normalize(query)));
  visible = [...visible].sort((a, b) => sort === "title" ? a.title.localeCompare(b.title, "vi") : b[sort] - a[sort]);
  function navigate(id) { setTab(id); setQuery(""); setFormat("all"); setTag(""); setStatus(""); setUnread(false); }
  function submitPost(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!form.get("title").trim() || !form.get("body").trim()) return;
    update("posts", [{ id: crypto.randomUUID(), title: form.get("title").trim(), body: form.get("body").trim(), topic: form.get("topic"), author: data.name || "Bạn đọc" }, ...(data.posts || [])]);
    setEditing(false);
  }
  return <>
    <nav className="main-nav" aria-label="Điều hướng chính">{tabs.map(([id, label, icon]) => <button key={id} className={tab === id ? "active" : ""} onClick={() => navigate(id)}><span aria-hidden="true">{icon}</span>{label}</button>)}</nav>
    {(tab === "home" || tab === "genres") && <>
      <form className="search" onSubmit={(event) => { event.preventDefault(); update("searches", [...new Set([query, ...(data.searches || [])])].filter(Boolean).slice(0, 8)); }}>
        <label className="sr" htmlFor="query">Tên truyện, tác giả hoặc thể loại</label><input id="query" name="q" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm một câu chuyện mới…" /><button type="submit">Tìm kiếm</button>
      </form>
      <div className="chips" aria-label="Định dạng">{[["all", "Dành cho bạn"], ...Object.entries(types)].map(([id, label]) => <button className={format === id ? "selected" : ""} key={id} onClick={() => setFormat(id)} aria-pressed={format === id}>{label}</button>)}</div>
      {tab === "genres" && <div className="filters">
        <label>Thể loại<select aria-label="Thể loại" value={tag} onChange={(event) => setTag(event.target.value)}><option value="">Tất cả</option>{[...new Set(works.flatMap((work) => work.tags))].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Tình trạng<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Tất cả</option><option value="complete">Hoàn thành</option><option value="ongoing">Đang cập nhật</option></select></label>
        <label>Sắp xếp<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="reads">Được đọc nhiều</option><option value="rating">Đánh giá cao</option><option value="title">Tên A–Z</option></select></label>
        <label className="check"><input type="checkbox" checked={unread} onChange={(event) => setUnread(event.target.checked)} />Chưa đọc</label>
      </div>}
      {tab === "home" && !query && visible[0] && <Link className="hero" href={`/works/${visible[0].id}`}><img src={`/art/${visible[0].cover}.png`} alt="" /><div><p className="eyebrow">LỰA CHỌN HÔM NAY</p><h1>{visible[0].title}</h1><p>{visible[0].synopsis}</p><span className="hero-cta">Bắt đầu đọc ↗</span></div></Link>}
      <div className="section-title"><h2>{tab === "genres" ? "Tìm câu chuyện của bạn" : "Những thế giới đang chờ"}</h2><button className="text-button" onClick={() => { setSort("reads"); setTab("genres"); }}>Xếp hạng ↗</button></div>
      {visible.length === 0 && <p className="empty" role="status">Chưa có truyện phù hợp. Thử đổi bộ lọc nhé.</p>}
      <div className="book-grid">{visible.map((work) => <Book work={work} key={work.id} />)}</div>
    </>}
    {tab === "following" && <><p className="eyebrow">THEO DÕI</p><h1>Những tác giả bạn thích.</h1>{followed.length === 0 ? <div className="empty"><p>Theo dõi tác giả ở trang truyện để gặp lại câu chuyện của họ tại đây.</p><button onClick={() => navigate("home")}>Khám phá tác giả</button></div> : <div className="book-grid">{followed.map((work) => <Book key={work.id} work={work} />)}</div>}</>}
    {tab === "community" && <><div className="section-title"><div><p className="eyebrow">CỘNG ĐỒNG</p><h1>Góc chuyện trò.</h1></div><button onClick={() => setEditing(true)}>Viết bài</button></div><p className="muted">Bài viết của bạn tự lưu riêng trên server khi đăng nhập.</p><div className="chips">{[["", "Tất cả"], ["reading", "Góc đọc sách"], ["creative", "Sáng tác"]].map(([key, label]) => <button className={topic === key ? "selected" : ""} onClick={() => setTopic(key)} key={key}>{label}</button>)}</div>
      {editing && <form className="editor" onSubmit={submitPost}><label>Tiêu đề<input name="title" required maxLength={120} /></label><label>Nội dung<textarea name="body" required maxLength={5000} rows={5} /></label><label>Chủ đề<select name="topic"><option value="reading">Góc đọc sách</option><option value="creative">Sáng tác</option></select></label><div><button type="submit">Lưu bài viết</button> <button type="button" className="secondary" onClick={() => setEditing(false)}>Hủy</button></div></form>}
      {(data.posts || []).filter((post) => !topic || topic === post.topic).map((post) => <article className="post" key={post.id}><p className="eyebrow">{post.author}</p><h2>{post.title}</h2><p>{post.body}</p><div className="actions"><button className="secondary" aria-pressed={Boolean(data[`post-like/${post.id}`])} onClick={() => update(`post-like/${post.id}`, !data[`post-like/${post.id}`])}>{data[`post-like/${post.id}`] ? "♥ Đã thích" : "♡ Thích"}</button><button className="text-button" onClick={() => update("posts", data.posts.filter((item) => item.id !== post.id))}>Xóa bài</button></div></article>)}
      {(data.posts || []).filter((post) => !topic || topic === post.topic).length === 0 && <p className="empty">Chưa có bài viết trong chủ đề này.</p>}
    </>}
    {tab === "profile" && <><p className="eyebrow">KHÔNG GIAN CỦA BẠN</p><h1>{data.name || "Bạn đọc"}</h1><AccountPanel /><DraftsPanel /><form className="search" onSubmit={(event) => { event.preventDefault(); update("name", new FormData(event.currentTarget).get("name").trim()); }}><label className="sr" htmlFor="name">Tên hiển thị</label><input key={data.name || ""} id="name" name="name" placeholder="Tên hiển thị" defaultValue={data.name || ""} required maxLength={60} /><button>Lưu hồ sơ</button></form><div className="section-title"><h2>Tủ sách</h2><span className="muted">Tự lưu lên server khi đăng nhập</span></div><div className="chips">{[["history", "Đang đọc"], ["saved", "Đã lưu"]].map(([key, label]) => <button key={key} className={shelf === key ? "selected" : ""} onClick={() => setShelf(key)}>{label}</button>)}</div><div className="book-grid">{works.filter((work) => data[`${shelf === "history" ? "progress" : "saved"}/${work.id}`]).map((work) => <Book work={work} key={work.id} />)}</div></>}
  </>;
}
