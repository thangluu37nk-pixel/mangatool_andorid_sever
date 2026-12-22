"use client";
import { useState } from 'react';
import { useLibrary } from './local-store.js';
export default function DraftsPanel() {
  const [data, update] = useLibrary();
  const [selected, setSelected] = useState(null);
  const drafts = data.drafts || [];
  const draft = drafts.find(entry => entry.id === selected);
  function create() {
    const entry = { id: crypto.randomUUID(), title: '', body: '', topic: '', author: data.name || 'Bạn đọc' };
    update('drafts', [entry, ...drafts]); setSelected(entry.id);
  }
  function change(key, value) { update('drafts', drafts.map(entry => entry.id === selected ? { ...entry, [key]: value } : entry)); }
  function remove(id) { if (confirm('Xóa bản thảo này? Thao tác sẽ được đồng bộ sang thiết bị khác.')) { update('drafts', drafts.filter(entry => entry.id !== id)); if (selected === id) setSelected(null); } }
  return <section><div className="section-title"><h2>Bản thảo của tôi</h2><button onClick={create}>Viết truyện</button></div>
    {draft && <div className="editor"><label htmlFor="draft-title">Tên tác phẩm</label><input id="draft-title" value={draft.title} maxLength={120} onChange={e => change('title', e.target.value)} /><label htmlFor="draft-body">Nội dung bản thảo</label><textarea id="draft-body" rows={10} value={draft.body} onChange={e => change('body', e.target.value)} /><p>Tự lưu lên server khi đã đăng nhập. Chờ trạng thái đã lưu trước khi đóng trang.</p><button className="secondary" onClick={() => setSelected(null)}>Về danh sách bản thảo</button></div>}
    {!draft && drafts.map(entry => <article className="post" key={entry.id}><h3>{entry.title || 'Bản thảo mới'}</h3><p>{entry.body.slice(0, 120)}</p><div className="actions"><button onClick={() => setSelected(entry.id)}>Mở bản thảo</button><button className="secondary" onClick={() => remove(entry.id)}>Xóa bản thảo</button></div></article>)}
    {drafts.length === 0 && <p className="empty">Những ý tưởng hay xứng đáng có một trang giấy.</p>}
  </section>;
}
