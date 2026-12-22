import { DataError } from './github-data.js';
export const fail = code => { throw new DataError(code, 400); };
export const text = (value, max, required = false) => { if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail('invalid_fields'); return value.trim(); };
export const choice = (value, allowed) => { if (!allowed.includes(value)) fail('invalid_fields'); return value; };
export const identifier = value => { if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(value)) fail('invalid_id'); return value; };
export const image = value => { if (['rain', 'stars'].includes(value)) return value; try { const url = new URL(value); if (url.protocol === 'https:' && !url.username && !url.password && value.length < 2000) return value; } catch {} return fail('invalid_image_url'); };
const lines = (values, limit, max) => { if (!Array.isArray(values) || values.length > limit) fail('invalid_fields'); return values.map(x => text(x, max, true)); };
export function chapter(input, format) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('invalid_fields');
  const result = { id: identifier(input.id), title: text(input.title, 160, true) };
  if (format === 'novel') result.paragraphs = lines(input.paragraphs, 1500, 10000);
  if (format === 'comic') { result.images = lines(input.images, 200, 2000).map(image); result.captions = lines(input.captions || [], 200, 4000); }
  if (format === 'chat') { if (!Array.isArray(input.messages) || input.messages.length > 1500) fail('invalid_fields'); result.messages = input.messages.map(x => ({ speaker: text(x.speaker, 80, true), text: text(x.text, 5000, true) })); }
  if (!(result.paragraphs?.length || result.images?.length || result.messages?.length)) fail('empty_chapter');
  return result;
}
export function work(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('invalid_fields');
  const format = choice(input.format, ['novel', 'comic', 'chat']);
  if (!Array.isArray(input.chapters) || input.chapters.length > 300) fail('invalid_fields');
  const chapters = input.chapters.map(x => chapter(x, format));
  if (new Set(chapters.map(x => x.id)).size !== chapters.length) fail('duplicate_chapter');
  const publication = choice(input.publication || 'draft', ['draft', 'pending', 'published', 'rejected', 'archived']);
  if (publication === 'published' && !chapters.length) fail('empty_chapter');
  return { id: identifier(input.id), title: text(input.title, 160, true), author: text(input.author, 160, true), format, synopsis: text(input.synopsis || '', 5000), cover: image(input.cover || 'rain'), accent: choice(input.accent || 'plum', ['plum', 'mint']), status: choice(input.status || 'ongoing', ['ongoing', 'complete']), tags: lines(input.tags || [], 20, 60), chapters, publication };
}
export function simpleRecord(collection, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('invalid_fields');
  const result = { id: identifier(input.id) };
  if (collection === 'categories') return { ...result, name: text(input.name, 80, true), enabled: input.enabled !== false };
  if (collection === 'pages') { if (!['home', 'classify', 'following', 'community', 'profile'].includes(input.id)) fail('invalid_page'); return { ...result, title: text(input.title, 80, true), enabled: input.id === 'profile' || input.enabled !== false, order: Number.isInteger(input.order) ? Math.max(0, Math.min(input.order, 99)) : 0 }; }
  if (collection === 'banners') return { ...result, title: text(input.title, 160, true), image: image(input.image || 'rain'), workId: identifier(input.workId), enabled: input.enabled !== false };
  if (collection === 'announcements') return { ...result, title: text(input.title, 160, true), body: text(input.body, 5000, true), enabled: input.enabled !== false };
  if (collection === 'reports') return { ...result, reason: text(input.reason, 1000, true), target: text(input.target, 160, true), status: choice(input.status || 'open', ['open', 'resolved', 'dismissed']), note: text(input.note || '', 2000) };
  return fail('invalid_collection');
}
export async function readJson(request, limit = 850000) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new DataError('invalid_request', 415);
  const reader = request.body?.getReader(); if (!reader) fail('invalid_request');
  const chunks = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > limit) { await reader.cancel(); throw new DataError('document_too_large', 413); } chunks.push(value); }
  try { const value = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (!value || Array.isArray(value) || typeof value !== 'object') throw Error(); return value; } catch { fail('invalid_request'); }
}
