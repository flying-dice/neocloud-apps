// The app's state: the board the node reports (the server, its settings and the names), where the person is, and the
// sheet or question in front. Screens read `app` and call these functions; nothing else changes it. Where the person is
// follows the prototype's Navigation (requirements/prototype/Sources/DnsApp.swift): one path for the iPhone's stack and
// the open thing for the iPad's columns, so either layout shows the same place.
import * as api from './api.ts';
import { blankDraft, canAdd, canonicalAddress, canonicalName, keyOf, matching, sorted } from './model.ts';
import type { AppState, DnsRecord, Field, Open, Page } from './types.ts';

export const app: AppState = $state({
  board: null,
  loaded: false,
  failed: false,
  query: '',
  path: [{ kind: 'names' }],
  open: null,
  placesShown: false,
  expanded: false,
  compact: false,
  draft: null,
  closing: false,
  alert: null,
  removed: {},
  log: null,
  changing: null,
});

const messageOf = (error: unknown): string => (error as Error).message || 'The node didn’t answer.';
const notice = (title: string, error: unknown) => { app.alert = { kind: 'notice', title, message: messageOf(error) }; };

export const records = (): DnsRecord[] => app.board?.records ?? [];
export const recordByKey = (key: string | null | undefined): DnsRecord | undefined => records().find(record => keyOf(record) === key);
export const shown = (): DnsRecord[] => (app.failed ? [] : matching(records(), app.query));
export const offers = (capability: string): boolean => !!app.board?.server.capabilities?.includes(capability);

// ---- Reading the board ----

/** Reads the board. A name open in the detail that has gone (an agent or another window removed it, story 015) is
 *  remembered, so the detail can say what went. */
export async function load(): Promise<void> {
  try {
    const board = await api.readBoard();
    const before = records();
    board.records = sorted(board.records);
    const openKey = app.open?.kind === 'name' ? app.open.key : null;
    const phoneKey = app.path.flatMap(route => (route.kind === 'name' ? [route.key] : []))[0] ?? null;
    for (const key of [openKey, phoneKey]) {
      const gone = key && !board.records.some(record => keyOf(record) === key) ? before.find(record => keyOf(record) === key) : undefined;
      if (gone && key) app.removed[key] = gone;
    }
    app.board = board;
    app.loaded = true;
    app.failed = false;
  } catch (error) {
    console.warn('DNS didn’t load:', error);
    app.failed = !app.board;
    app.loaded = true;
  }
}

/** Reads the log, while it is open. */
export async function loadLog(): Promise<void> {
  if (!offers('log')) { app.log = null; return; }
  try { app.log = await api.readLog(); } catch (error) { console.warn('The log didn’t load:', error); }
}

const logOpen = () => (app.compact ? app.path.some(route => route.kind === 'page' && route.page === 'log')
  : app.open?.kind === 'page' && app.open.page === 'log');

/** Reads the board on start and every 2 seconds while the window is shown, so changes made elsewhere show (story 015). */
export function start(): () => void {
  void load();
  const timer = setInterval(() => {
    if (document.hidden) return;
    void load();
    if (logOpen()) void loadLog();
  }, 2000);
  return () => clearInterval(timer);
}

// ---- Where the person is ----

/** The DNS page: on iPhone back from Names; on iPad the places column shown. */
export function showPlaces(): void { app.path = []; app.placesShown = true; }

/** Names chosen in the DNS page: on iPad, back to the three columns with the places put away. */
export function showNames(): void {
  app.path = [{ kind: 'names' }];
  if (app.open?.kind === 'page') app.open = null;
  app.placesShown = false;
}

export function openTarget(target: Open): void {
  app.open = target;
  app.path = target.kind === 'name' ? [{ kind: 'names' }, target] : [target];
  // As iPadOS Notes in portrait: choosing a name puts the places away. A page opens beside the DNS page instead.
  if (target.kind === 'name') app.placesShown = false;
  if (target.kind === 'page' && target.page === 'log') { app.log = null; void loadLog(); }
}

export const openPage = (page: Page) => openTarget({ kind: 'page', page });

/** A name chosen from the list (or another address of the open one): replaces what the panel shows. */
export function choose(key: string): void {
  app.open = { kind: 'name', key };
  const last = app.path.at(-1);
  if (last?.kind === 'name') app.path = [...app.path.slice(0, -1), { kind: 'name', key }];
  else app.path = [{ kind: 'names' }, { kind: 'name', key }];
}

/** The open thing is gone, or done with: back to the list (iPhone) or the empty panel (iPad). */
export function close(): void {
  app.open = null;
  const last = app.path.at(-1);
  if (last && last.kind !== 'names') app.path = app.path.slice(0, -1);
}

/** A setting saved: on iPhone back to the DNS page, where its row shows the new value (decision 003). On iPad the DNS
 *  page is beside it, so the page stays open and the row changes there. */
function saved(): void {
  if (app.path.at(-1)?.kind === 'page') app.path = app.path.slice(0, -1);
}

/** The phone's stack popped by its back button or a swipe: the state follows. */
export function poppedTo(screen: string | undefined): void {
  if (screen === 'dns') { app.path = []; app.open = null; }
  if (screen === 'names') { app.path = [{ kind: 'names' }]; if (app.open?.kind === 'name') app.open = null; }
}

// ---- Names ----

export function newName(): void {
  app.draft = blankDraft();
  app.closing = false;
}

export function editDraft(field: Field | 'subdomains', value: string | boolean): void {
  if (!app.draft) return;
  if (field === 'subdomains') app.draft.subdomains = value as boolean;
  else app.draft[field] = value as string;
  app.draft.refusal = null;
}

/** A field left, or Returned in: its problem may now show (story 004). */
export function touch(field: Field): void {
  if (app.draft && !app.draft.touched.includes(field)) app.draft.touched = [...app.draft.touched, field];
}

/** Cancel: typing asks once before it is thrown away (story 008). */
export function cancelDraft(): void {
  const draft = app.draft;
  if (!draft) return;
  if (!draft.name.trim() && !draft.address.trim() && !draft.subdomains) closeSheet();
  else app.alert = { kind: 'discard' };
}

export function closeSheet(): void { app.closing = true; }
export function sheetGone(): void { app.draft = null; app.closing = false; }

/** Adds, closes, and opens the new name, shown even where the search would have hidden it (story 004). */
export async function addDraft(): Promise<void> {
  const draft = app.draft;
  if (!draft || !canAdd(draft)) return;
  draft.adding = true;
  try {
    const record = await api.addRecord({ name: canonicalName(draft.name), address: canonicalAddress(draft.address) ?? draft.address.trim(),
      subdomains: draft.subdomains });
    const added = { name: record.name, address: record.address, subdomains: !!record.subdomains };
    if (app.board) app.board.records = sorted([...records().filter(item => keyOf(item) !== keyOf(added)), added]);
    if (!matching([added], app.query).length) app.query = '';
    choose(keyOf(added));
    closeSheet();
  } catch (error) {
    if (app.draft === draft) draft.refusal = messageOf(error);
  } finally {
    draft.adding = false;
  }
}

export function askDelete(record: DnsRecord): void { app.alert = { kind: 'delete', record }; }

/** Deletes one name and address (story 005); the detail closes and the list shows the names that are left. */
export async function deleteRecord(record: DnsRecord): Promise<void> {
  app.alert = null;
  try {
    await api.removeRecord(record);
    if (app.board) app.board.records = records().filter(item => keyOf(item) !== keyOf(record));
    if (app.open?.kind === 'name' && app.open.key === keyOf(record)) close();
    else if (app.path.at(-1)?.kind === 'name' && (app.path.at(-1) as { key: string }).key === keyOf(record)) close();
  } catch (error) {
    notice('Couldn’t Delete', error);
  }
}

// ---- The server and its settings ----

/** Turns the server on or off (story 002); it says so while the node makes the change. */
export async function setOn(on: boolean): Promise<void> {
  app.changing = on ? 'on' : 'off';
  try { await api.setServer(on); await load(); }
  catch (error) { notice(on ? 'Couldn’t Turn On' : 'Couldn’t Turn Off', error); }
  finally { app.changing = null; }
}

/** Makes the server again and starts it (story 006). */
export async function retry(): Promise<void> {
  app.changing = 'on';
  try { await api.retryServer(); await load(); }
  catch (error) { notice('Couldn’t Retry', error); }
  finally { app.changing = null; }
}

async function saveBoard(request: Promise<unknown>, title: string): Promise<boolean> {
  try { await request; await load(); return true; }
  catch (error) { notice(title, error); return false; }
}

export async function savePort(text: string): Promise<void> {
  if (await saveBoard(api.saveSetting('port', text.trim()), 'Couldn’t Save')) saved();
}
export async function saveUpstreams(entries: string[]): Promise<void> {
  if (await saveBoard(api.saveSetting('upstream', entries.join(', ')), 'Couldn’t Save')) saved();
}
export async function setLogEveryQuestion(on: boolean): Promise<void> {
  await saveBoard(api.saveSetting('log_every', on), 'Couldn’t Save');
}
export async function connectDocker(text: string): Promise<void> {
  if (await saveBoard(api.connectDocker(text.trim()), 'Couldn’t Connect')) saved();
}
