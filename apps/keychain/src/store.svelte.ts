// The window's state and what changes it: the keychain's phase, its items, the open place and item, the password the
// person asked to see, New Item and the alert. Screens read `app` and call these functions; nothing else changes it.
// As the prototype's Store (requirements/prototype/Sources/Model.swift).
import * as api from './api.ts';
import {
  ALL, WORDS, accounts, canAdd, emptyDraft, inScope, isEmptyDraft, matches, refusal, sameItem, sorted,
  type Draft, type Item, type Phase, type Reveal, type Scope,
} from './keychain.ts';

export interface Sheet { draft: Draft; adding: boolean; error: string; closing: boolean }
export type Alert = { kind: 'delete'; id: number; source: HTMLElement | null } | { kind: 'discard'; source: HTMLElement | null } | null;

export const app = $state({
  phase: { kind: 'opening' } as Phase,
  items: [] as Item[],
  /** The chosen place; null while the places show on a phone (back from the list). */
  scope: ALL as Scope | null,
  query: '',
  selection: null as number | null,
  reveal: { kind: 'hidden' } as Reveal,
  copied: null as 'account' | 'password' | null,
  deleting: false,
  deleteError: '',
  sheet: null as Sheet | null,
  alert: null as Alert,
  /** One column (a phone, a narrow window) rather than the split view's columns. */
  compact: true,
  /** iPad: the item has the window (the expand button). */
  expanded: false,
});

export const ready = () => app.phase.kind === 'ready';
export const selected = (): Item | undefined => app.items.find(item => item.id === app.selection);
export const scoped = () => app.items.filter(item => inScope(item, app.scope));
export const visible = () => (ready() ? sorted(app.items.filter(item => inScope(item, app.scope) && matches(item, app.query))) : []);
export const places = () => accounts(app.items);
export const searching = () => !!app.query.trim();

// ---- Identity: the backend knows an item by its service and account; the rows by a number, kept while the window is open ----

const ids = new Map<string, number>();
let nextId = 1;
const keyOf = (named: api.Named) => named.service.toLowerCase() + '\u001f' + named.account;

/** Takes the backend's list: the items as it holds them now, in its order, each keeping the number it was first given. */
function take(list: unknown): void {
  const entries = (list as api.List | null)?.items;
  if (!Array.isArray(entries)) throw new Error('The keychain returned an invalid list.');
  app.items = entries.filter(entry => typeof entry?.service === 'string' && typeof entry?.account === 'string').map(entry => {
    const key = keyOf(entry);
    if (!ids.has(key)) ids.set(key, nextId++);
    return { id: ids.get(key)!, service: entry.service, account: entry.account };
  });
  // A place or an item the keychain no longer has closes.
  if (app.scope?.kind === 'account' && !app.items.some(item => inScope(item, app.scope))) app.scope = ALL;
  if (app.selection !== null && !selected()) closeItem();
}

// ---- Opening (stories 010, 014) ----

function readHealth(health: api.Health | null): Phase {
  if (health?.credential_access === true && health.readiness === 'ready') return { kind: 'ready' };
  if (health?.credential_access === false && typeof health.reason === 'string' && health.reason.trim()) return { kind: 'unavailable', reason: health.reason };
  return { kind: 'failed' };
}

export async function open(): Promise<void> {
  app.phase = { kind: 'opening' };
  try {
    const health = await api.health();
    const phase = health.ok ? readHealth(health.data) : { kind: 'failed' as const };
    if (phase.kind === 'ready') {
      const answer = await api.list();
      if (!answer.ok) throw new Error(answer.error);
      take(answer.data);
    }
    app.phase = phase;
  } catch {
    app.phase = { kind: 'failed' };
  }
}

// ---- Places, search and the open item (stories 001–003) ----

export function openScope(scope: Scope): void {
  app.scope = scope;
  // Story 002: a place that doesn't hold the open item closes it.
  const item = selected();
  if (item && !inScope(item, scope)) closeItem();
}

export function search(text: string): void {
  app.query = text;
  // Story 004: a search that hides the open item forgets its password, and closes it.
  const item = selected();
  if (item && !matches(item, text)) closeItem();
}

export function openItem(id: number): void {
  if (app.selection !== id) forget();
  app.selection = id;
}

export function closeItem(): void {
  forget();
  app.selection = null;
}

/** Back to the places (a phone): nothing chosen, nothing open. */
export function showPlaces(): void {
  closeItem();
  app.scope = null;
}

// ---- Show, hide and copy (stories 004, 005, 013) ----

/** Each request's ticket: an answer for an older ticket is stale and changes nothing. */
let ticket = 0;

/**
 * Forget the password: hidden again, any answer on its way is stale, and a password this window copied leaves the
 * clipboard (decision 003).
 */
export function forget(): void {
  ticket++;
  if (app.copied === 'password') void navigator.clipboard?.writeText('').catch(() => {});
  app.reveal = { kind: 'hidden' };
  app.copied = null;
  app.deleteError = '';
}

const revealRefusal = (status: number, error: string) =>
  status === 404 ? WORDS.gone : status === 422 ? WORDS.notText : status === 423 || status === 403 ? WORDS.locked : error || WORDS.noAnswer;

export async function show(): Promise<void> {
  const item = selected();
  if (!item || app.reveal.kind === 'asking') return;
  const mine = ++ticket;
  app.reveal = { kind: 'asking' };
  app.copied = null;
  let reveal: Reveal;
  try {
    const answer = await api.reveal(item);
    reveal = answer.ok && typeof answer.data?.password === 'string'
      ? { kind: 'shown', password: answer.data.password }
      : { kind: 'refused', why: revealRefusal(answer.status, answer.error) };
  } catch {
    reveal = { kind: 'refused', why: WORDS.noAnswer };
  }
  if (mine === ticket && app.selection === item.id) app.reveal = reveal;
}

export const hide = () => forget();

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function copyAccount(): Promise<void> {
  const item = selected();
  if (item && await writeClipboard(item.account)) app.copied = 'account';
}

export async function copyPassword(): Promise<void> {
  if (app.reveal.kind === 'shown' && await writeClipboard(app.reveal.password)) app.copied = 'password';
}

// ---- Delete (story 009) ----

export function askDelete(source: HTMLElement | null): void {
  const item = selected();
  if (item && !app.deleting) app.alert = { kind: 'delete', id: item.id, source };
}

export async function remove(): Promise<void> {
  const item = selected();
  app.alert = null;
  if (!item || app.deleting) return;
  app.deleting = true;
  app.deleteError = '';
  try {
    const answer = await api.remove(item);
    if (answer.ok) {
      closeItem();
      take(answer.data);
    } else if (app.selection === item.id) {
      app.deleteError = WORDS.deleteRefused;
    }
  } catch {
    if (app.selection === item.id) app.deleteError = WORDS.noAnswer;
  } finally {
    app.deleting = false;
  }
}

// ---- New Item (stories 006–008, 013) ----

export function newItem(): void {
  if (ready() && !app.sheet) app.sheet = { draft: emptyDraft(), adding: false, error: '', closing: false };
}

export function edit(field: keyof Draft, value: string): void {
  if (!app.sheet || app.sheet.adding) return;
  app.sheet.draft[field] = value;
  app.sheet.error = '';
}

/** Cancel closes at once when nothing was typed; otherwise it asks first (story 008). */
export function cancelSheet(source: HTMLElement | null = null): void {
  if (!app.sheet || app.sheet.adding || app.sheet.closing) return;
  if (isEmptyDraft(app.sheet.draft)) closeSheet();
  else app.alert = { kind: 'discard', source };
}

export function closeSheet(): void {
  if (app.sheet) app.sheet.closing = true;
}

/** The sheet has gone. */
export function sheetGone(): void {
  app.sheet = null;
}

const addRefusal = (status: number, error: string) =>
  status === 404 ? WORDS.missing : status === 409 ? WORDS.held : error || WORDS.noAnswer;

export async function save(): Promise<void> {
  const sheet = app.sheet;
  if (!sheet || sheet.adding || !canAdd(sheet.draft)) return;
  const draft = { service: sheet.draft.service.trim(), account: sheet.draft.account.trim(), password: sheet.draft.password };
  sheet.error = refusal(sheet.draft, app.items);
  if (sheet.error) return;
  sheet.adding = true;
  try {
    const answer = await api.add(draft);
    if (!answer.ok) {
      sheet.error = addRefusal(answer.status, answer.error);
      return;
    }
    take(answer.data);
    // The new item opens, hidden; a place or search that would hide it is cleared.
    const added = app.items.find(item => sameItem(item, draft));
    if (added) {
      if (!inScope(added, app.scope)) app.scope = ALL;
      if (!matches(added, app.query)) app.query = '';
      openItem(added.id);
    }
    closeSheet();
  } catch {
    sheet.error = WORDS.noAnswer;
  } finally {
    sheet.adding = false;
  }
}

// ---- Start ----

/** Opens the keychain; leaving the window forgets a shown password (decision 003). */
export function start(): () => void {
  const leave = () => { if (document.visibilityState === 'hidden') forget(); };
  const unload = () => forget();
  document.addEventListener('visibilitychange', leave);
  window.addEventListener('pagehide', unload);
  void open();
  return () => {
    document.removeEventListener('visibilitychange', leave);
    window.removeEventListener('pagehide', unload);
  };
}
