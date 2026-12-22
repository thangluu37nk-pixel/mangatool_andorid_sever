import test from 'node:test';
import assert from 'node:assert/strict';
import { toDocument, fromDocument } from '../app/ui/local-store.js';

test('web adapter preserves the shared Android document and keeps offsets device specific', () => {
  const document = {
    name: 'Bạn đọc', paper: 2, searches: ['mưa'], 'saved/story': false,
    'progress/story': { chapterId: 'chapter-2', readAt: 123456 },
    'draft/a': { id: 'a', title: 'Bản thảo', body: 'Tiếng Việt', topic: '', author: 'Bạn đọc' },
    'comment/chapter/story/chapter-2/c': { id: 'c', title: '', body: 'Hay', topic: '', author: 'Bạn đọc' },
    'fraction/story/chapter-2': 7500,
    'future/field': { preserve: true },
  };
  const local = fromDocument(document, { 'offset/story/chapter-2': 123, drafts: [{ id: 'obsolete' }] });
  assert.equal(local['offset/story/chapter-2'], 123);
  assert.equal(local.dark, true);
  assert.equal(local.drafts.length, 1);
  assert.deepEqual(toDocument(local), document);
});
test('legacy theme converts to paper while old removed drafts do not return', () => {
  assert.equal(toDocument({ dark: true }).paper, 2);
  const local = fromDocument({}, { drafts: [{ id: 'old' }], 'saved/story': true });
  assert.equal(local.drafts, undefined);
  assert.deepEqual(toDocument(local), {});
});
