// The app's state: the assistants and chats from the backend (pins, archive, Recently Deleted, read, alerts, group
// members, permission mode and effort are all kept there, so they follow the person between devices), the open filter
// and chat, the sheets and the alert. Screens read `app` and call these functions; nothing else changes it.
import { api } from './api.js';
import { FILTERS, filterById, unavailable } from './model.js';

export const app = $state({
  assistants: [],
  providers: {},
  chats: [],
  loaded: false,
  failed: '',
  filter: 'all',
  selected: null,
  compact: false,
  /** Select Chats: the ids picked, or null. */
  picking: null,
  /** Edit Pins: pinning and unpinning from the list, or false. */
  editingPins: false,
  sheets: [],
  alert: null,
  error: '',
  /** For New Chat, before there is a chat to keep them on. */
  effort: 'Medium',
  mode: 'Ask',
  /** Unsent text by chat id (or 'new'), and attachments: [{ id, title, text }]. */
  drafts: {},
  attachments: {},
});

export const assistantById = id => app.assistants.find(assistant => assistant.id === id);
export const chatById = id => app.chats.find(chat => chat.id === id);
export const nameOf = id => assistantById(id)?.name ?? 'Removed assistant';
export const reasonFor = id => unavailable(assistantById(id), app.providers);
export const canChatWith = id => !reasonFor(id);
export const chatsIn = filter => app.chats.filter(filterById(filter).matches).sort((a, b) => b.updated.localeCompare(a.updated));
export const countIn = filter => app.chats.filter(filterById(filter).matches).length;
export { FILTERS };

/** Puts the backend's copy of a chat in the list; `items` stay as they were when the copy has none (the list's). */
function put(doc) {
  const index = app.chats.findIndex(c => c.id === doc.id);
  const chat = { ...doc, items: doc.items ?? app.chats[index]?.items ?? [] };
  if (index >= 0) app.chats[index] = chat; else app.chats.push(chat);
  return chat;
}

/** Changes what's kept about some chats (PATCH): shown at once, then the backend's answer replaces it. */
export async function update(ids, fields) {
  for (const id of ids) {
    const index = app.chats.findIndex(c => c.id === id);
    if (index >= 0) app.chats[index] = { ...app.chats[index], ...fields };
  }
  await Promise.all(ids.map(id => api('chats/' + id, { method: 'PATCH', body: fields }).then(put).catch(error => {
    app.alert = { kind: 'notice', title: 'Couldn’t Change the Chat', message: error.message };
    return load();
  })));
}

// ---- Loading ----
export async function load() {
  try {
    const board = await api('agents');
    app.assistants = board.agents;
    app.providers = board.providers ?? {};
    board.chats.forEach(put);
    app.chats = app.chats.filter(chat => board.chats.some(entry => entry.id === chat.id));
    app.loaded = true;
    app.failed = '';
    // The list's previews need each chat's words: load them, a few at a time.
    const ids = board.chats.map(chat => chat.id);
    for (let i = 0; i < ids.length; i += 6) {
      await Promise.all(ids.slice(i, i + 6).map(id => api('chats/' + id).then(put).catch(() => {})));
    }
    app.chats.filter(chat => chat.working).forEach(chat => watch(chat.id));
  } catch (error) {
    console.warn('Chats didn’t load:', error); app.failed = error.message || 'Chats couldn’t load.';
  }
}

export function openFilter(filter) { app.filter = filter; app.selected = null; app.picking = null; app.editingPins = false; }
export function openChat(id) {
  app.selected = id;
  app.error = '';
  if (chatById(id)?.unread) update([id], { unread: false });
  api('chats/' + id).then(doc => { put(doc); if (doc.working) watch(id); }).catch(() => {});
}

// ---- Sheets: each animates away (closing) before it leaves the stack ----
export function openSheet(sheet) { app.sheets.push({ ...sheet, closing: false }); }
export function closeSheet(kind) {
  const sheet = kind ? app.sheets.findLast(s => s.kind === kind) : app.sheets.at(-1);
  if (sheet) sheet.closing = true;
}
export function sheetClosed(sheet) { app.sheets = app.sheets.filter(s => s !== sheet); }
export function closeAllSheets() { app.sheets.forEach(sheet => { sheet.closing = true; }); }

export function showHeader(chat) {
  if ((chat.members ?? []).length) openSheet({ kind: 'details', chat: chat.id });
  else openSheet({ kind: 'card', assistant: chat.agent, chat: chat.id });
}

// ---- A round: store the message, run it from the queue, and poll the chat until it stops working ----
const watching = new Set();
async function watch(id) {
  if (watching.has(id)) return;
  watching.add(id);
  let failures = 0;
  try {
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      try {
        const chat = put(await api('chats/' + id));
        failures = 0;
        if (!chat.working) {
          // Read already if it finished while open on screen.
          if (app.selected === id && chat.unread) update([id], { unread: false });
          break;
        }
      } catch {
        if (++failures >= 5) { if (app.selected === id) app.error = 'The chat stopped updating. Open it again to reload.'; break; }
      }
    }
  } finally {
    watching.delete(id);
  }
}
async function run(id) {
  try { put(await api(`chats/${id}/run`, { method: 'POST' })); } catch (error) { if (error.status) app.error = error.message; }
  watch(id);
}

/** The message as sent: what was typed, then each attached file in a fenced block. */
function compose(key) {
  const text = (app.drafts[key] ?? '').trim();
  const files = app.attachments[key] ?? [];
  if (!text && !files.length) return '';
  return [text, ...files.map(file => `\n\`${file.title}\`\n\n\`\`\`\n${file.text}\n\`\`\``)].join('\n').trim();
}
const MESSAGE_LIMIT = 16000;

export async function send(chatId) {
  const text = compose(chatId);
  if (!text) return;
  if (text.length > MESSAGE_LIMIT) { app.error = 'That’s too long to send: attach fewer or smaller files.'; return; }
  const chat = chatById(chatId);
  const saved = { draft: app.drafts[chatId], files: app.attachments[chatId] };
  app.drafts[chatId] = '';
  app.attachments[chatId] = [];
  app.error = '';
  try {
    put(await api(`chats/${chatId}/messages`, { method: 'POST', body: { text, effort: chat?.effort, mode: chat?.mode } }));
    run(chatId);
  } catch (error) {
    app.drafts[chatId] = saved.draft;
    app.attachments[chatId] = saved.files;
    app.error = error.message;
  }
}

/** New Chat: the chat is created by its first message, so there are no empty chats. */
export async function startChat(assistantId) {
  const text = compose('new');
  if (!text || !canChatWith(assistantId)) return;
  if (text.length > MESSAGE_LIMIT) { app.error = 'That’s too long to send: attach fewer or smaller files.'; return; }
  app.error = '';
  try {
    const chat = put(await api('chats', { method: 'POST', body: { agent: assistantId, text, effort: app.effort, mode: app.mode } }));
    app.drafts.new = '';
    app.attachments.new = [];
    app.filter ??= 'all';
    closeSheet('compose');
    openChat(chat.id);
    run(chat.id);
  } catch (error) {
    app.error = error.message;
  }
}

export async function stop(chatId) {
  try { const answer = await api(`chats/${chatId}/cancel`, { method: 'POST' }); if (answer.chat) put(answer.chat); }
  catch { app.error = 'The assistant didn’t stop. Try again.'; }
}
export async function answer(chatId, itemId, option) {
  try {
    const { chat } = await api(`chats/${chatId}/permissions/${encodeURIComponent(itemId)}`, { method: 'POST', body: { option: option.id } });
    put(chat);
    if (chat.working) watch(chatId);
  } catch (error) { app.error = error.message || 'The answer didn’t reach the assistant. Try again.'; }
}

// ---- Attachments ----
const TEXT_LIMIT = 200_000;
/** Reads files the person chose into the draft's attachments: text only, as the assistant is sent text. */
export async function attach(key, files) {
  const list = app.attachments[key] ?? [];
  const refused = [];
  for (const file of files) {
    const name = file.webkitRelativePath || file.name;
    if (file.size > TEXT_LIMIT) { refused.push(`${name} is too large`); continue; }
    const text = await file.text();
    if (text.includes('\u0000')) { refused.push(`${name} isn’t text`); continue; }
    list.push({ id: crypto.randomUUID(), title: name, text });
  }
  app.attachments[key] = list;
  app.error = refused.length ? `Not attached: ${refused.slice(0, 3).join(', ')}${refused.length > 3 ? '…' : ''}.` : '';
}
export function detach(key, attachment) {
  app.attachments[key] = (app.attachments[key] ?? []).filter(file => file.id !== attachment.id);
}

// ---- Groups ----
export function addMembers(chatId, ids) {
  const chat = chatById(chatId);
  if (chat) return update([chatId], { members: [...new Set([...(chat.members ?? []), ...ids])].filter(id => id !== chat.agent) });
}
export function removeMember(chatId, id) {
  const chat = chatById(chatId);
  if (chat) return update([chatId], { members: (chat.members ?? []).filter(member => member !== id) });
}

/** To Recently Deleted; from there, Delete Now removes it for good. */
export function deleteChats(ids) {
  if (ids.includes(app.selected)) app.selected = null;
  return update(ids, { deleted: true, pinned: false });
}
export async function deleteForever(ids) {
  for (const id of ids) {
    await api('chats/' + id, { method: 'DELETE' }).catch(() => {});
    app.chats = app.chats.filter(chat => chat.id !== id);
    if (app.selected === id) app.selected = null;
  }
}
