// The window's state and its requests. Screens read `app` and call these functions; nothing else changes it.
// The rules follow the prototype's Store (requirements/prototype/Sources/Model.swift): a note saves about 0.6 s after
// typing stops, on leaving it and when the window loses focus; a failed save holds the note (story 009); a blank note
// is gone for good when left; deleting asks nothing (decision 003) and Command-Z puts it back.
import { api } from './api.ts';
import { LIMIT, clip, isBlank, nameProblem, previewOf, titleOf } from './model.ts';
import type { AppState, Board, Folder, Note, NoteSummary, Place } from './types.ts';

export const app: AppState = $state({
  folders: [],
  notes: [],
  loaded: false,
  failed: false,
  place: 'all',
  note: null,
  draft: null,
  saveFailed: false,
  held: false,
  query: '',
  results: null,
  compact: true,
  expanded: false,
  alert: null,
});

const messageOf = (error: unknown): string => (error as Error).message || 'Notes couldn’t be reached.';
const notice = (title: string) => (error: unknown) => { app.alert = { kind: 'notice', title, message: messageOf(error) }; };

/** The open note's text as it stands: what was typed, or what was saved. */
export const shownText = (): string => app.draft ?? app.note?.text ?? '';
export const firstFolder = (): Folder | undefined => app.folders[0];
export const summaryOf = (id: number): NoteSummary | undefined => app.notes.find(note => note.id === id);
export const searching = (): boolean => app.query.trim() !== '' && app.place !== 'deleted';

/** A note's row as the board would list it, from the note read whole. A blank note isn't listed, unless it is the one
 *  open (a note being started shows in its list as "New Note", as iOS Notes lists it). */
function put(note: Note | null, id?: number): void {
  const index = app.notes.findIndex(n => n.id === (note?.id ?? id));
  if (!note || (isBlank(note.text) && app.note?.id !== note.id)) { if (index >= 0) app.notes.splice(index, 1); return; }
  const summary: NoteSummary = { id: note.id, folder: note.folder, title: titleOf(note.text), preview: previewOf(note.text),
    pinned: note.pinned, edited: note.edited, deleted: note.deleted };
  if (index >= 0) app.notes[index] = summary; else app.notes.push(summary);
}

/** The open note's changes that aren't about its text (pinned, folder, deleted), kept with its unsaved text. */
function changed(note: Note): void {
  if (app.note?.id === note.id) app.note = { ...note, text: app.note.text };
  const summary = summaryOf(note.id);
  if (summary) Object.assign(summary, { pinned: note.pinned, folder: note.folder, deleted: note.deleted, edited: note.edited });
  else put(note);
}

// ---- Loading, and what agents change (story 010): the board every 2 s while the window shows ----
export async function load(): Promise<void> {
  try {
    const board = await api<Board>('board');
    app.folders = board.folders;
    app.notes = board.notes;
    app.failed = false;
    // The board leaves blank notes out: the one being started stays in its list.
    if (app.note && app.note.deleted === null && !summaryOf(app.note.id)) put({ ...app.note, text: shownText() });
    if (typeof app.place === 'number' && !board.folders.some(f => f.id === app.place)) app.place = 'all';
    // An agent's change to the open note shows, unless the person has typed something not yet saved.
    const open = app.note;
    const listed = open && summaryOf(open.id);
    if (open && listed && listed.edited !== open.edited && app.draft === null && !saving) {
      const fresh = await api<Note>('notes/' + open.id);
      if (app.note?.id === fresh.id && app.draft === null) app.note = fresh;
    }
    if (searching()) await runSearch();
  } catch (error) {
    console.warn('Notes didn’t load:', error);
    if (!app.loaded) app.failed = true;
  } finally {
    app.loaded = true;
  }
}
export async function tryAgain(): Promise<void> { app.loaded = false; app.failed = false; await load(); }

let poll: ReturnType<typeof setInterval> | undefined;
export function follow(): () => void {
  poll = setInterval(() => { if (!document.hidden && !app.alert && !app.failed) void load(); }, 2000);
  return () => clearInterval(poll);
}

// ---- Search: every word, in any order, in notes outside Recently Deleted (story 003) ----
let searchTimer: ReturnType<typeof setTimeout> | undefined;
async function runSearch(): Promise<void> {
  const query = app.query;
  if (!searching()) { app.results = null; return; }
  const answer = await api<{ ids: number[] }>('search?q=' + encodeURIComponent(query)).catch(() => ({ ids: [] }));
  if (app.query === query) app.results = answer.ids;
}
export function search(text: string): void {
  app.query = text;
  clearTimeout(searchTimer);
  if (!searching()) { app.results = null; return; }
  searchTimer = setTimeout(runSearch, 200);
}

// ---- Places ----
export function openPlace(place: Place | null): void {
  app.place = place;
  app.query = '';
  app.results = null;
}

// ---- Typing and saving ----
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let saving: Promise<boolean> | null = null;

/** Typing: the text up to the limit, saved about 0.6 s after typing stops (not while a failed save holds it). */
export function type(text: string): string {
  if (!app.note || app.note.deleted !== null) return text;
  const kept = clip(text, LIMIT);
  app.draft = kept;
  const summary = summaryOf(app.note.id);
  if (summary) Object.assign(summary, { title: titleOf(kept), preview: previewOf(kept) });
  clearTimeout(saveTimer);
  if (!app.saveFailed) saveTimer = setTimeout(() => void save(), 600);
  return kept;
}

/** Saves what has been typed; false when it couldn't be saved (the note then says so, in red). */
export async function save(): Promise<boolean> {
  clearTimeout(saveTimer);
  while (saving) if (!(await saving)) return false;
  if (!app.note || app.draft === null) return true;
  const id = app.note.id, text = app.draft;
  saving = (async () => {
    try {
      const saved = await api<Note>('notes/' + id, { method: 'PUT', body: { text } });
      put(saved);
      if (app.note?.id === id) { app.note = { ...saved }; if (app.draft === text) app.draft = null; app.saveFailed = false; }
      return true;
    } catch {
      if (app.note?.id === id) app.saveFailed = true;
      return false;
    }
  })();
  try { return await saving; } finally { saving = null; }
}

/** Try Again, in the note's line. */
export async function retry(): Promise<boolean> {
  app.saveFailed = false;
  return save();
}

/**
 * Leaving the open note: what was typed is saved first, and a blank note goes for good. While a save has failed the
 * note holds the person (it asks, then does `then` once a retry saves). False when they stay.
 */
async function leaveNote(then: () => void | Promise<void>): Promise<boolean> {
  const note = app.note;
  if (!note) return true;
  if (app.saveFailed || !(await save())) { app.alert = { kind: 'leave-unsaved', then }; return false; }
  if (note.deleted === null && isBlank(shownText())) {
    put(null, note.id);
    api('notes/' + note.id, { method: 'DELETE' }).catch(() => {});
  }
  if (app.note?.id === note.id) { app.note = null; app.draft = null; app.held = false; }
  return true;
}

/** The leave-unsaved alert's Try Again: saved, the person goes where they were going; not saved, the note says so. */
export async function retryAndLeave(then: () => void | Promise<void>): Promise<void> {
  if (await retry()) { app.held = false; await then(); }
  else app.held = false;
}

/** A phone's back button took the open note away: gone if it's saved, held (and asked about) if not. */
export async function notePopped(): Promise<void> {
  if (!app.note) return;
  if (app.saveFailed) { app.held = true; app.alert = { kind: 'leave-unsaved', then: () => closeNote() }; return; }
  app.held = true;
  if (await leaveNote(closeNote)) app.held = false; else app.held = true;
}
function closeNote(): void { app.note = null; app.draft = null; app.held = false; }

// ---- Opening notes ----
let opening = 0;
export async function openNote(id: number): Promise<void> {
  if (app.note?.id === id) { app.held = false; return; }
  if (!(await leaveNote(() => openNote(id)))) return;
  const ticket = ++opening;
  try {
    const note = await api<Note>('notes/' + id);
    if (ticket !== opening) return;
    app.note = note; app.draft = null; app.saveFailed = false; app.held = false;
  } catch (error) { notice('Couldn’t Open the Note')(error); }
}

/** A blank note in the folder shown (Notes when all notes are shown), open and ready to type. Not among the deleted. */
export async function compose(): Promise<void> {
  if (app.place === 'deleted' || !app.loaded || app.failed) return;
  if (!(await leaveNote(compose))) return;
  const folder = typeof app.place === 'number' ? app.place : firstFolder()?.id;
  try {
    const note = await api<Note>('notes', { method: 'POST', body: { folder } });
    if (app.place === null) app.place = 'all';
    app.query = ''; app.results = null;
    app.note = note; app.draft = null; app.saveFailed = false; app.held = false;
    put(note);
  } catch (error) { notice('Couldn’t Start a Note')(error); }
}

// ---- Pin, move, delete, recover ----
export async function togglePin(id: number): Promise<void> {
  const pinned = !(app.note?.id === id ? app.note.pinned : summaryOf(id)?.pinned);
  try { changed(await api<Note>(`notes/${id}/pin`, { method: 'POST', body: { pinned } })); } catch (error) { notice('Couldn’t Pin the Note')(error); }
}

export async function moveTo(id: number, folder: number): Promise<void> {
  try { changed(await api<Note>(`notes/${id}/move`, { method: 'POST', body: { folder } })); } catch (error) { notice('Couldn’t Move the Note')(error); }
}

/** The note deleted last, for Command-Z: it comes back as it was, pinned or not. */
let lastDeleted: { id: number; pinned: boolean } | null = null;

/** Delete: to Recently Deleted, unpinned, asking nothing (decision 003); a blank note goes for good. */
export async function trash(id: number): Promise<void> {
  const open = app.note?.id === id;
  if (open && (app.saveFailed || !(await save()))) { app.alert = { kind: 'leave-unsaved', then: () => trash(id) }; return; }
  const pinned = (open ? app.note?.pinned : summaryOf(id)?.pinned) ?? false;
  try {
    const note = await api<Note | null>(`notes/${id}/trash`, { method: 'POST' });
    if (note) { changed(note); lastDeleted = { id, pinned }; } else put(null, id);
    if (app.note?.id === id) closeNote();
  } catch (error) { notice('Couldn’t Delete the Note')(error); }
}

export async function undoDelete(): Promise<void> {
  const last = lastDeleted;
  lastDeleted = null;
  if (!last) return;
  try {
    let note = await api<Note>(`notes/${last.id}/recover`, { method: 'POST' });
    if (last.pinned) note = await api<Note>(`notes/${last.id}/pin`, { method: 'POST', body: { pinned: true } });
    changed(note);
  } catch (error) { notice('Couldn’t Put the Note Back')(error); }
}

/** Recover: back to its folder, or to the first folder when its own has gone. */
export async function recover(id: number): Promise<void> {
  try {
    const note = await api<Note>(`notes/${id}/recover`, { method: 'POST' });
    changed(note);
    if (app.note?.id === id) app.note = note;
  } catch (error) { notice('Couldn’t Recover the Note')(error); }
}

/** Delete Now: only a note already in Recently Deleted (story 008). */
export async function deleteForever(id: number): Promise<void> {
  try {
    await api(`notes/${id}`, { method: 'DELETE' });
    put(null, id);
    if (app.note?.id === id) closeNote();
  } catch (error) { notice('Couldn’t Delete the Note')(error); }
}

// ---- Folders (story 005) ----
/** New Folder's Save: a name in use is refused in Files' words, in an alert whose OK goes back to the name. */
export async function addFolder(name: string): Promise<void> {
  const problem = nameProblem(name, app.folders);
  if (problem) { app.alert = { kind: 'name-taken', name, problem }; return; }
  try {
    const folder = await api<Folder>('folders', { method: 'POST', body: { name: name.trim() } });
    if (!app.folders.some(f => f.id === folder.id)) app.folders.push(folder);
    openPlace(folder.id);
  } catch (error) { app.alert = { kind: 'name-taken', name, problem: messageOf(error) }; }
}

/** Delete Folder (not the first): its notes to Recently Deleted, blank ones gone, then All Notes is shown. */
export async function deleteFolder(id: number): Promise<void> {
  if (id === firstFolder()?.id) return;
  if (app.note?.folder === id && app.note.deleted === null && !(await leaveNote(() => deleteFolder(id)))) return;
  try {
    await api(`folders/${id}`, { method: 'DELETE' });
    app.folders = app.folders.filter(f => f.id !== id);
    const at = Date.now();
    for (const note of app.notes) if (note.folder === id && note.deleted === null) Object.assign(note, { deleted: at, pinned: false });
    if (app.place === id) openPlace('all');
    void load();
  } catch (error) { notice('Couldn’t Delete the Folder')(error); }
}

/** How many of a folder's notes would wait in Recently Deleted. */
export const notesWithText = (folder: number): number => app.notes.filter(n => n.folder === folder && n.deleted === null).length;
