// The app's state: the assistants and chats from the backend (pins, archive, Recently Deleted, read, alerts, group
// members, permission mode and effort are all kept there, so they follow the person between devices), the open filter
// and chat, the sheets and the alert. Screens read `app` and call these functions; nothing else changes it.
import { api, type ApiError } from './api.ts';
import { FILTERS, filterById, unavailable } from './model.ts';
import type { AppState, Assistant, Board, Chat, ChatDoc, ChatFields, DraftKey, FilterId, PermissionItem, PermissionOption, Sheet, SheetKind, SheetRequest } from './types.ts';

export const app: AppState = $state({
  assistants: [],
  providers: {},
  chats: [],
  loaded: false,
  failed: '',
  filter: 'all',
  selected: null,
  compact: false,
  expanded: false,
  picking: null,
  editingPins: false,
  sheets: [],
  alert: null,
  error: '',
  effort: 'Medium',
  mode: 'Ask',
  drafts: {},
  attachments: {},
});

const messageOf = (error: unknown): string => (error as Error).message;

export const assistantById = (id: number | null | undefined): Assistant | undefined => app.assistants.find(assistant => assistant.id === id);
export const chatById = (id: number | null | undefined): Chat | undefined => app.chats.find(chat => chat.id === id);
export const nameOf = (id: number): string => assistantById(id)?.name ?? 'Removed assistant';
export const reasonFor = (id: number): string | null => unavailable(assistantById(id), app.providers);
export const canChatWith = (id: number): boolean => !reasonFor(id);
export const chatsIn = (filter: FilterId): Chat[] => app.chats.filter(filterById(filter).matches).sort((a, b) => b.updated.localeCompare(a.updated));
export const countIn = (filter: FilterId): number => app.chats.filter(filterById(filter).matches).length;
export { FILTERS };

/** Puts the backend's copy of a chat in the list; `items` stay as they were when the copy has none (the list's). */
function put(doc: ChatDoc): Chat {
  const index = app.chats.findIndex(c => c.id === doc.id);
  const chat: Chat = { ...doc, items: doc.items ?? app.chats[index]?.items ?? [] };
  if (index >= 0) app.chats[index] = chat; else app.chats.push(chat);
  return chat;
}

/** Changes what's kept about some chats (PATCH): shown at once, then the backend's answer replaces it. */
export async function update(ids: number[], fields: ChatFields): Promise<void> {
  for (const id of ids) {
    const index = app.chats.findIndex(c => c.id === id);
    if (index >= 0) app.chats[index] = { ...app.chats[index], ...fields };
  }
  await Promise.all(ids.map(id => api<ChatDoc>('chats/' + id, { method: 'PATCH', body: fields }).then(put).catch(error => {
    app.alert = { kind: 'notice', title: 'Couldn’t Change the Chat', message: messageOf(error) };
    return load();
  })));
}

// ---- Loading ----
export async function load(): Promise<void> {
  try {
    const board = await api<Board>('agents');
    app.assistants = board.agents;
    app.providers = board.providers ?? {};
    board.chats.forEach(put);
    app.chats = app.chats.filter(chat => board.chats.some(entry => entry.id === chat.id));
    app.loaded = true;
    app.failed = '';
    // The list's previews need each chat's words: load them, a few at a time.
    const ids = board.chats.map(chat => chat.id);
    for (let i = 0; i < ids.length; i += 6) {
      await Promise.all(ids.slice(i, i + 6).map(id => api<ChatDoc>('chats/' + id).then(put).catch(() => {})));
    }
    app.chats.filter(chat => chat.working).forEach(chat => watch(chat.id));
  } catch (error) {
    console.warn('Chats didn’t load:', error); app.failed = messageOf(error) || 'Chats couldn’t load.';
  }
}

export function openFilter(filter: FilterId): void { app.filter = filter; app.selected = null; app.picking = null; app.editingPins = false; }
export function openChat(id: number): void {
  app.selected = id;
  app.error = '';
  if (chatById(id)?.unread) update([id], { unread: false });
  api<ChatDoc>('chats/' + id).then(doc => { put(doc); if (doc.working) watch(id); }).catch(() => {});
}

// ---- Sheets: each animates away (closing) before it leaves the stack ----
export function openSheet(sheet: SheetRequest): void { app.sheets.push({ ...sheet, closing: false }); }
export function closeSheet(kind?: SheetKind): void {
  const sheet = kind ? app.sheets.findLast(s => s.kind === kind) : app.sheets.at(-1);
  if (sheet) sheet.closing = true;
}
export function sheetClosed(sheet: Sheet): void { app.sheets = app.sheets.filter(s => s !== sheet); }
export function closeAllSheets(): void { app.sheets.forEach(sheet => { sheet.closing = true; }); }

export function showHeader(chat: Chat): void {
  if ((chat.members ?? []).length) openSheet({ kind: 'details', chat: chat.id });
  else openSheet({ kind: 'card', assistant: chat.agent, chat: chat.id });
}

// ---- A round: store the message, run it from the queue, and poll the chat until it stops working ----
const watching = new Set<number>();
/** Whether a chat's assistant can run here. When it can't, a turn still marked as working (an imported one) never ends
 *  by itself, so there is nothing to poll for: only Stop ends it. */
const canRun = (id: number): boolean => { const chat = chatById(id); return !!chat && canChatWith(chat.agent); };
async function watch(id: number): Promise<void> {
  if (watching.has(id) || !canRun(id)) return;
  watching.add(id);
  let failures = 0;
  try {
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      // A load() since the last poll may have found the provider offline.
      if (!canRun(id)) break;
      try {
        const chat = put(await api<ChatDoc>('chats/' + id));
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
async function run(id: number): Promise<void> {
  try { put(await api<ChatDoc>(`chats/${id}/run`, { method: 'POST' })); } catch (error) {
    if ((error as ApiError).status) app.error = messageOf(error);
    // This server can't run it, so no reply will come.
    if ((error as ApiError).status === 501) return;
  }
  watch(id);
}

/** The message as sent: what was typed, then each attached file in a fenced block. */
function compose(key: DraftKey): string {
  const text = (app.drafts[key] ?? '').trim();
  const files = app.attachments[key] ?? [];
  if (!text && !files.length) return '';
  return [text, ...files.map(file => `\n\`${file.title}\`\n\n\`\`\`\n${file.text}\n\`\`\``)].join('\n').trim();
}
const MESSAGE_LIMIT = 16000;

export async function send(chatId: number): Promise<void> {
  if (!canRun(chatId)) return;
  const text = compose(chatId);
  if (!text) return;
  if (text.length > MESSAGE_LIMIT) { app.error = 'That’s too long to send: attach fewer or smaller files.'; return; }
  const chat = chatById(chatId);
  const saved = { draft: app.drafts[chatId], files: app.attachments[chatId] };
  app.drafts[chatId] = '';
  app.attachments[chatId] = [];
  app.error = '';
  try {
    put(await api<ChatDoc>(`chats/${chatId}/messages`, { method: 'POST', body: { text, effort: chat?.effort, mode: chat?.mode } }));
    run(chatId);
  } catch (error) {
    app.drafts[chatId] = saved.draft;
    app.attachments[chatId] = saved.files;
    app.error = messageOf(error);
  }
}

/** New Chat: the chat is created by its first message, so there are no empty chats. */
export async function startChat(assistantId: number): Promise<void> {
  const text = compose('new');
  if (!text || !canChatWith(assistantId)) return;
  if (text.length > MESSAGE_LIMIT) { app.error = 'That’s too long to send: attach fewer or smaller files.'; return; }
  app.error = '';
  try {
    const chat = put(await api<ChatDoc>('chats', { method: 'POST', body: { agent: assistantId, text, effort: app.effort, mode: app.mode } }));
    app.drafts.new = '';
    app.attachments.new = [];
    app.filter ??= 'all';
    closeSheet('compose');
    openChat(chat.id);
    run(chat.id);
  } catch (error) {
    app.error = messageOf(error);
  }
}

export async function stop(chatId: number): Promise<void> {
  try { const answer = await api<{ chat?: ChatDoc }>(`chats/${chatId}/cancel`, { method: 'POST' }); if (answer.chat) put(answer.chat); }
  catch { app.error = 'The assistant didn’t stop. Try again.'; }
}
export async function answer(chatId: number, itemId: PermissionItem['id'], option: PermissionOption): Promise<void> {
  try {
    const { chat } = await api<{ chat: ChatDoc }>(`chats/${chatId}/permissions/${encodeURIComponent(itemId)}`, { method: 'POST', body: { option: option.id } });
    put(chat);
    if (chat.working) watch(chatId);
  } catch (error) { app.error = messageOf(error) || 'The answer didn’t reach the assistant. Try again.'; }
}

// ---- Attachments ----
const TEXT_LIMIT = 200_000;
/** Reads files the person chose into the draft's attachments: text only, as the assistant is sent text. */
export async function attach(key: DraftKey, files: File[]): Promise<void> {
  const list = app.attachments[key] ?? [];
  const refused: string[] = [];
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
export function detach(key: DraftKey, attachment: { id: string }): void {
  app.attachments[key] = (app.attachments[key] ?? []).filter(file => file.id !== attachment.id);
}

// ---- Groups ----
export function addMembers(chatId: number, ids: number[]): Promise<void> | undefined {
  const chat = chatById(chatId);
  if (chat) return update([chatId], { members: [...new Set([...(chat.members ?? []), ...ids])].filter(id => id !== chat.agent) });
}
export function removeMember(chatId: number, id: number): Promise<void> | undefined {
  const chat = chatById(chatId);
  if (chat) return update([chatId], { members: (chat.members ?? []).filter(member => member !== id) });
}

/** To Recently Deleted; from there, Delete Now removes it for good. */
export function deleteChats(ids: number[]): Promise<void> {
  if (app.selected !== null && ids.includes(app.selected)) app.selected = null;
  return update(ids, { deleted: true, pinned: false });
}
export async function deleteForever(ids: number[]): Promise<void> {
  for (const id of ids) {
    try {
      await api('chats/' + id, { method: 'DELETE' });
    } catch (error) {
      app.alert = { kind: 'notice', title: 'Couldn’t Change the Chat', message: messageOf(error) };
      continue;
    }
    app.chats = app.chats.filter(chat => chat.id !== id);
    if (app.selected === id) app.selected = null;
  }
}
