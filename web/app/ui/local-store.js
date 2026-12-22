"use client";

import { useSyncExternalStore } from "react";
import { mergeData, equalData } from "../../lib/github-sync.js";
import { AccountApi } from "../../lib/account-api.js";
const listeners = new Set();
const initialStatus = { busy: false, error: null, conflicts: [], remote: {}, lastSynced: null, connected: false, pending: false, identity: null };
let status = initialStatus;
function readGuest() {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(window.localStorage.getItem('mangatool') || '{}'); } catch { return {}; }
}
function saveGuest(value) {
  try { if (typeof window !== 'undefined') window.localStorage.setItem('mangatool', JSON.stringify(value)); }
  catch { setStatus({ error: 'guest_storage_unavailable' }); }
}
let client = null, user = null, data = readGuest(), base = {}, snapshotValue = JSON.stringify(data), scheduled;
function emit() { listeners.forEach(callback => callback()); }
function subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); }
export function useAccountStatus() { return useSyncExternalStore(subscribe, () => status, () => initialStatus); }
function setStatus(change) { status = { ...status, ...change }; emit(); }
export function accountIdentity() { return user; }
export function accountState() { return status; }
function readLocal() { return data; }
function replaceData(next, nextBase = base) {
  data = next; base = nextBase; snapshotValue = JSON.stringify(data);
  setStatus({ pending: Boolean(user) && !equalData(toDocument(data), base) });
}
export function toDocument(local) {
  const data = { ...(local._syncExtras || {}) };
  const scalar = ['name', 'fontSize', 'spacing', 'paper', 'horizontal', 'awake', 'searches'];
  for (const [key, value] of Object.entries(local)) {
    if (scalar.includes(key) || /^(saved|author|rating|like|post-like|fraction|page|chat)\//.test(key)) data[key] = value;
    if (key.startsWith('progress/')) data[key] = { chapterId: value, readAt: local[`readAt/${key.slice(9)}`] || 0 };
  }
  if (Object.hasOwn(local, 'dark') && !Object.hasOwn(local, 'paper')) data.paper = local.dark ? 2 : 0;
  for (const [key, entries] of Object.entries(local)) {
    if (!Array.isArray(entries)) continue;
    const prefix = key === 'drafts' ? 'draft/' : key === 'posts' ? 'post/' : key.startsWith('comments/') ? `comment/${key.slice(9)}/` : null;
    if (prefix) for (const entry of entries) if (entry.id) data[prefix + entry.id] = entry;
  }
  return data;
}
export function fromDocument(data, previous) {
  const local = Object.fromEntries(Object.entries(previous).filter(([key]) => key.startsWith('offset/')));
  const extras = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('progress/') && value && typeof value === 'object') {
      local[key] = value.chapterId; local[`readAt/${key.slice(9)}`] = value.readAt || 0;
    } else if (/^(draft|post|comment)\//.test(key)) {
      const collection = key.startsWith('draft/') ? 'drafts' : key.startsWith('post/') ? 'posts' : `comments/${key.slice(8).slice(0, key.slice(8).lastIndexOf('/'))}`;
      (local[collection] ||= []).push(value);
    } else if (['name', 'fontSize', 'spacing', 'paper', 'horizontal', 'awake', 'searches'].includes(key) || /^(saved|author|rating|like|post-like|fraction|page|chat)\//.test(key)) local[key] = value;
    else extras[key] = value;
  }
  if (Object.hasOwn(local, 'paper')) local.dark = local.paper === 2;
  local._syncExtras = extras;
  return local;
}
function apply(next, nextBase) { replaceData(fromDocument(next, data), nextBase); }
function schedule() {
  clearTimeout(scheduled);
  if (client && !status.conflicts.length) {
    scheduled = setTimeout(syncAccount, 400);
    scheduled.unref?.();
  }
}
export function updateLibrary(key, value) {
  if (JSON.stringify(data[key]) === JSON.stringify(value)) return;
  const next = { ...data, [key]: value };
  if (key.startsWith('progress/')) next[`readAt/${key.slice(9)}`] = Date.now();
  replaceData(next); if (!user) saveGuest(next); schedule();
}
export function useLibrary() { return [JSON.parse(useSyncExternalStore(subscribe, () => snapshotValue, () => '{}')), updateLibrary]; }
export async function connectAccount(getToken, fetcher) {
  if (status.busy || user) return false;
  setStatus({ busy: true, error: null });
  const guest = toDocument(data);
  try {
    const nextClient = new AccountApi(getToken, fetcher);
    // The server creates the account atomically. Existing account data wins over guest data.
    const remote = await nextClient.initialize(guest);
    if (!remote) throw Error('concurrent_changes');
    const merged = remote.created ? mergeData(guest, toDocument(data), remote.data).data : remote.data;
    client = nextClient; user = remote.user;
    data = {};
    apply(merged, remote.data);
    if (remote.created) saveGuest({});
    setStatus({ connected: true, identity: user, conflicts: [], remote: {}, lastSynced: new Date().toISOString() });
    return true;
  } catch (error) { setStatus({ error: error.message }); return false; }
  finally { setStatus({ busy: false }); if (status.pending) schedule(); }
}
export function accountError(code) { setStatus({ error: code }); }
export async function syncAccount() {
  if (!client || status.busy || status.conflicts.length) return;
  setStatus({ busy: true, error: null });
  try {
    const result = await client.sync(base, () => toDocument(data), conflict => {
      apply(conflict.data, conflict.remote);
      setStatus({ conflicts: conflict.conflicts, remote: conflict.remote });
    });
    if (result) {
      const current = mergeData(result.sent, toDocument(data), result.data);
      apply(current.data, result.data);
      setStatus({ conflicts: current.conflicts, remote: result.data, lastSynced: new Date().toISOString() });
    }
  } catch (error) { setStatus({ error: error.message }); }
  finally {
    setStatus({ busy: false });
    if (status.pending && !status.error && !status.conflicts.length) schedule();
  }
}
export async function disconnectAccount(beforeDisconnect) {
  if (status.busy) return false;
  if (status.pending) await syncAccount();
  if (status.pending || status.conflicts.length) { setStatus({ error: 'pending_logout' }); return false; }
  if (beforeDisconnect) {
    try { await beforeDisconnect(); }
    catch (error) { setStatus({ error: error.message }); return false; }
  }
  clearTimeout(scheduled); client = null; user = null; data = readGuest(); base = {}; snapshotValue = JSON.stringify(data);
  setStatus({ ...initialStatus });
  return true;
}
export function resolveAccountConflict(key, useRemote) {
  if (status.busy) return;
  const next = toDocument(data);
  if (useRemote) { if (Object.hasOwn(status.remote, key)) next[key] = status.remote[key]; else delete next[key]; }
  apply(next, base); setStatus({ conflicts: status.conflicts.filter(item => item !== key) }); schedule();
}
export function localDocument() { return toDocument(readLocal()); }
export function libraryValue(key, fallback) { return data[key] ?? fallback; }
