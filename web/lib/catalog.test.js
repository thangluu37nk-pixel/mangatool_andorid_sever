import test from "node:test";
import assert from "node:assert/strict";
import { getChapter, getWork, listWorks } from "./catalog.js";

test("tìm không dấu và chỉ trả metadata trong danh mục", () => {
  const [work] = listWorks("tram mua");
  assert.equal(work.id, "tram-mua");
  assert.equal(work.chapters[0].paragraphs, undefined);
  assert.deepEqual(listWorks("khong-co-ket-qua"), []);
});

test("chương hợp lệ, chương liền kề và trường hợp không tìm thấy", () => {
  assert.equal(getWork("missing"), null);
  assert.equal(getChapter("tram-mua", "missing"), null);
  assert.equal(getChapter("tram-mua", "ve-cuoi").nextId, "duong-ray");
  assert.equal(getChapter("tram-mua", "duong-ray").previousId, "ve-cuoi");
  assert.equal(getChapter("tin-nhan-quy-dao", "kenh-so-bay").messages.length, 4);
});

test("mọi chương được mở từ danh mục đều có nội dung đúng định dạng", () => {
  const formats = new Set();
  for (const work of listWorks()) {
    formats.add(work.format);
    assert.ok(work.chapters.length > 0);
    for (const item of work.chapters) {
      const chapter = getChapter(work.id, item.id);
      const content = { comic: chapter.images, novel: chapter.paragraphs, chat: chapter.messages }[work.format];
      assert.ok(content?.length > 0, `${work.id}/${item.id} must be readable`);
    }
  }
  assert.deepEqual([...formats].sort(), ["chat", "comic", "novel"]);
});
