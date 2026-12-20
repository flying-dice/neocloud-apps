// The app's state and what changes it, as the prototype's Store (requirements/prototype/Sources/Model.swift) has it,
// over the backend (api.ts). The screens read `app` and call these functions; nothing here touches the DOM.
import * as api from './api.ts';
import type { ApiError } from './api.ts';
import * as rules from './rules.ts';
import type { Backlink, Note, NoteSection, Place, Question, SaveState, SearchHit, Sheet } from './types.ts';

export const app = $state({
  loaded: false,
  /** The notes didn't load. */
  failed: false,
  notebooks: [] as { id: number; name: string; count?: number }[],
  /** The open notebook. */
  notebook: 0,
  /** The open notebook's notes. */
  notes: [] as Note[],
  /** What the notes column shows; null on a phone while the places are on top. */
  place: { kind: 'all' } as Place | null,
  /** The open note. */
  selected: null as number | null,
  /** Whether the open note is being written (else read). */
  writing: false,
  /** The open note's Markdown as the person has it while writing, without the leading `# Title` the title line stands
   *  for (draftHead, decisions/004). */
  draft: '',
  draftHead: '',
  /** The title while writing it (stories/010): renamed when committed. */
  draftTitle: '',
  /** A note made just now: its title is offered first. */
  fresh: null as number | null,
  /** A note made just now with its title (today's, a followed link, Go to Note's Make): its text is offered first. */
  ready: null as number | null,
  save: 'saved' as SaveState,
  /** An agent changed the open note while the person had unsaved text: their version (stories/016). */
  conflict: null as Note | null,
  /** The open note was deleted elsewhere: its title, while the person decides (stories/016). */
  deletedElsewhere: null as string | null,
  asking: null as Question | null,
  sheets: [] as Sheet[],
  /** The notes' search. */
  query: '',
  /** One column (a phone, a narrow window). */
  compact: true,
  /** iPad: the note fills the window (the list hidden). */
  expanded: false,
  /** iPad: the places column is showing. */
  placesShown: false,
  /** Moves the search field's text when the app changes it (a new note clears the search). */
  searchVersion: 0,
});

// MARK: Reading the notebook

export const now = () => new Date();
export const openNotebook = () => app.notebooks.find(n => n.id === app.notebook) ?? app.notebooks[0];
export const noteById = (id: number | null) => (id == null ? undefined : app.notes.find(n => n.id === id));
export const openNote = () => noteById(app.selected);
export const noteTitled = (title: string) => app.notes.find(n => rules.same(n.title, title));
/** How many notes a notebook holds: the open one's as it is now, the others' as last loaded. */
export const countOf = (id: number) => (id === app.notebook ? app.notes.length : app.notebooks.find(n => n.id === id)?.count ?? 0);
/** While a save is failing, a conflict waits for a choice, or text is being rescued from a deleted note, the person
 *  stays with the note, so nothing typed is lost (stories/016, decisions/006). */
export const locked = () => app.save === 'failed' || !!app.conflict || app.deletedElsewhere != null;

export const placeTitle = (place: Place | null) => {
  switch (place?.kind ?? 'all') {
    case 'bookmarked': return 'Bookmarked';
    case 'graph': return 'Graph';
    case 'tag': return '#' + (place as { tag: string }).tag;
    default: return 'All Notes';
  }
};
export const samePlace = (a: Place | null, b: Place | null) => !!a && !!b && a.kind === b.kind && (a.kind !== 'tag' || a.tag === (b as { tag: string }).tag);

const tagCache = new Map<string, string[]>();
/** A note's tags (remembered by its text). */
export function tagsOf(note: Note): string[] {
  let found = tagCache.get(note.body);
  if (!found) { found = rules.tags(note.body); tagCache.set(note.body, found); }
  return found;
}

/** Every tag in the open notebook with how many notes carry it, in name order. */
export function allTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const note of app.notes) for (const tag of tagsOf(note)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => (a.tag < b.tag ? -1 : 1));
}

const newestFirst = (a: Note, b: Note) => Number(b.bookmarked) - Number(a.bookmarked) || b.updated.localeCompare(a.updated) || b.id - a.id;

export function notesIn(place: Place): Note[] {
  const chosen = place.kind === 'bookmarked' ? app.notes.filter(n => n.bookmarked)
    : place.kind === 'tag' ? app.notes.filter(n => tagsOf(n).includes(place.tag)) : app.notes;
  return [...chosen].sort(newestFirst);
}

/** Bookmarked first (except where bookmarks are the place), then iOS 18 Notes' date groups. */
export function sections(place: Place): NoteSection[] {
  const list = notesIn(place);
  const out: NoteSection[] = [];
  const marked = place.kind === 'bookmarked' ? [] : list.filter(n => n.bookmarked);
  if (marked.length) out.push({ title: 'Bookmarked', notes: marked });
  const today = now();
  for (const note of list) {
    if (place.kind !== 'bookmarked' && note.bookmarked) continue;
    const title = rules.group(new Date(note.updated), today);
    const last = out[out.length - 1];
    if (last && last.title === title && last.notes !== marked) last.notes.push(note);
    else out.push({ title, notes: [note] });
  }
  return out;
}

/** Title matches first, then the most recent; at most 50; plain text, ignoring capitals (stories/007). */
export function search(query: string): SearchHit[] {
  const q = [...query].slice(0, rules.MAX_QUERY).join('').trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const note of app.notes) {
    const titleMatch = note.title.toLowerCase().includes(q);
    const line = note.body.split('\n').find(l => l.toLowerCase().includes(q));
    if (!titleMatch && line === undefined) continue;
    hits.push({ note, line: line !== undefined ? rules.plain(line) : rules.excerpt(note.body), titleMatch });
  }
  return hits.sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch) || b.note.updated.localeCompare(a.note.updated)).slice(0, 50);
}

/** The notes that link here, each with the line that mentions it (stories/005), newest first. */
export function backlinks(note: Note): Backlink[] {
  const out: Backlink[] = [];
  for (const other of app.notes) {
    if (other.id === note.id) continue;
    const line = rules.prose(other.body).find(l => rules.linksInLine(l).some(t => rules.same(t, note.title)));
    if (line !== undefined) out.push({ note: other, line: rules.plain(line) });
  }
  return out.sort((a, b) => b.note.updated.localeCompare(a.note.updated));
}

/** Each linked pair of notes once. */
export function edges(): [number, number][] {
  const pairs = new Set<string>();
  for (const note of app.notes) for (const title of rules.links(note.body)) {
    const target = noteTitled(title);
    if (target && target.id !== note.id) pairs.add([note.id, target.id].sort((a, b) => a - b).join(','));
  }
  return [...pairs].map(pair => pair.split(',').map(Number) as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export const titleProblem = (title: string, id: number) => rules.titleProblem(title, app.notes.filter(n => n.id !== id).map(n => n.title));

/** The links in other notes that renaming `id` would change. */
export function linksChanging(id: number): number {
  const note = noteById(id);
  if (!note) return 0;
  return app.notes.filter(n => n.id !== id && rules.links(n.body).some(t => rules.same(t, note.title))).length;
}

/** The Markdown as written: the folded heading (naming `title` when given) and the text under it. */
export function draftBody(title?: string): string {
  if (title === undefined || !app.draftHead) return app.draftHead + app.draft;
  const lines = app.draftHead.split('\n');
  const at = Math.max(0, lines.findIndex(l => l.trim()));
  lines[at] = '# ' + title;
  return lines.join('\n') + app.draft;
}

/** Whether the open note has text the backend doesn't. */
export const unsaved = () => { const note = openNote(); return !!note && app.writing && draftBody() !== note.body; };

// MARK: Loading

function take(note: Note) {
  const at = app.notes.findIndex(n => n.id === note.id);
  if (at < 0) app.notes.push(note); else app.notes[at] = note;
}

/** The note's Markdown as the writer shows it: a leading `# Title` folded into the title line (decisions/004). */
function beginDraft(note: Note) {
  app.draftHead = rules.head(note.body, note.title);
  app.draft = note.body.slice(app.draftHead.length);
  app.draftTitle = note.title;
}

export async function load(notebook: number | null = app.notebook || null) {
  try {
    const result = await api.workspace(notebook);
    app.notebooks = result.notebooks;
    app.notebook = result.notebook;
    app.notes = result.notes;
    app.failed = false;
  } catch {
    app.failed = true;
  }
  app.loaded = true;
}

let polling = false;
/** Counts the app's own writes: a refresh that a write overtook is stale, and is dropped (a note made while it was on
 *  its way is not "deleted elsewhere"). */
let writes = 0;
const wrote = () => { writes++; };
/** What changed elsewhere (an agent, another window): the list follows, and the open note too, unless the person has
 *  text of their own in it, when they choose whose to keep (stories/016). */
export async function refresh() {
  if (polling || saving || !app.loaded || app.failed || document.hidden) return;
  polling = true;
  try {
    const before = openNote();
    const hadUnsaved = unsaved();
    const since = writes;
    const result = await api.workspace(app.notebook);
    if (saving || since !== writes || result.notebook !== app.notebook || before?.id !== openNote()?.id) return;
    app.notebooks = result.notebooks;
    app.notes = result.notes;
    if (!before || app.deletedElsewhere != null) return;
    const latest = openNote();
    if (!latest) {
      // Kept on screen while the person decides: their text is still the draft.
      app.notes.push(before);
      app.deletedElsewhere = before.title;
    } else if (latest.revision !== before.revision) {
      if (hadUnsaved) { app.notes[app.notes.findIndex(n => n.id === before.id)] = before; app.conflict = latest; }
      else if (!app.writing || app.save !== 'failed') beginDraft(latest);
    }
  } catch {
    // A missed poll changes nothing: the next one tries again.
  } finally {
    polling = false;
  }
}

// MARK: Saving (stories/002 and 016)

let saving = false;
let timer: ReturnType<typeof setTimeout> | undefined;

/** The person typed: kept without saving, about 0.8 s after they stop. Typing again after a failed save tries again. */
export function typed(text: string) {
  app.draft = text;
  if (app.conflict || app.deletedElsewhere != null) return;
  app.save = 'saving';
  clearTimeout(timer);
  timer = setTimeout(() => { void saveNow(); }, 800);
}

/** Saves the open note's text now, if it has changed. */
export async function saveNow(): Promise<boolean> {
  clearTimeout(timer);
  const note = openNote();
  if (!note || app.conflict || app.deletedElsewhere != null) return false;
  const body = draftBody();
  if (body === note.body) { app.save = 'saved'; return true; }
  if ([...body].length > rules.MAX_BODY) { app.save = 'saved'; return false; }
  saving = true;
  try {
    wrote();
    const saved = await api.saveNote(note.id, body, note.revision);
    take(saved);
    app.save = draftBody() === saved.body ? 'saved' : 'saving';
    return true;
  } catch (failure) {
    const status = (failure as ApiError).status;
    if (status === 409) {
      const result = await api.workspace(app.notebook).catch(() => null);
      const theirs = result?.notes.find(n => n.id === note.id);
      if (theirs) { app.conflict = theirs; app.save = 'saved'; return false; }
    }
    if (status === 404) { app.deletedElsewhere = note.title; app.save = 'saved'; return false; }
    app.save = 'failed';
    return false;
  } finally {
    saving = false;
  }
}

/** Keep Mine: the person's text replaces the agent's. */
export async function keepMine() {
  const theirs = app.conflict;
  if (!theirs) return;
  app.conflict = null;
  take({ ...theirs });
  await saveNow();
}

/** Use Theirs: the agent's text, and the person's unsaved changes go. */
export function useTheirs() {
  const theirs = app.conflict;
  if (!theirs) return;
  take(theirs);
  beginDraft(theirs);
  app.conflict = null;
  app.save = 'saved';
}

/** The open note was deleted elsewhere: its text as a new note, or let it go. */
export async function rescueDeleted(keep: boolean) {
  const title = app.deletedElsewhere;
  const note = openNote();
  app.deletedElsewhere = null;
  if (note) app.notes = app.notes.filter(n => n.id !== note.id);
  const free = freeTitle(title ?? 'Untitled');
  const body = draftBody(free);
  app.selected = null;
  app.writing = false;
  app.save = 'saved';
  if (keep) await newNote(free, body);
}

/** A free title: `Untitled`, then `Untitled 2`, `Untitled 3`. */
export function freeTitle(base = 'Untitled') {
  if (!noteTitled(base)) return base;
  let n = 2;
  while (noteTitled(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

// MARK: Changing it

/** Open a note: an empty one ready to write, the rest ready to read. */
export function open(id: number) {
  const note = noteById(id);
  if (!note || (locked() && id !== app.selected)) return;
  if (app.selected !== id && unsaved()) void saveNow();
  app.selected = id;
  beginDraft(note);
  app.draftTitle = app.fresh === id ? '' : note.title;
  app.writing = !note.body;
  app.save = 'saved';
  if (app.fresh !== id) app.fresh = null;
  if (app.ready !== id) app.ready = null;
}

/** Back from the note (the back button, or another place chosen): what was written is kept. */
export function closeNote() {
  if (locked()) return;
  if (app.writing) void finishWriting();
  app.selected = null;
  app.writing = false;
  app.fresh = app.ready = null;
}

/** Edit: the open note's Markdown, ready to write. */
export function edit() {
  const note = openNote();
  if (!note) return;
  beginDraft(note);
  app.writing = true;
}

/** New Note: made, listed at once (any search cleared), and open ready for its title (or, given one, its text). */
export async function newNote(title?: string, body = '') {
  if (locked()) return;
  if (unsaved()) await saveNow();
  let note: Note;
  try {
    wrote();
    note = await api.addNote(app.notebook, title, title !== undefined);
    if (body) note = await api.saveNote(note.id, body, note.revision);
  } catch {
    app.failed = !app.loaded;
    return;
  }
  take(note);
  clearSearch();
  if (app.place?.kind !== 'all') app.place = { kind: 'all' };
  app.fresh = title === undefined ? note.id : null;
  app.ready = title === undefined ? null : note.id;
  open(note.id);
}

export function clearSearch() {
  if (!app.query) return;
  app.query = '';
  app.searchVersion++;
}

/** Today's note: made if missing (ready to write), else opened (stories/009). */
export async function openToday() {
  const title = rules.dayTitle(now());
  app.place = { kind: 'all' };
  const note = noteTitled(title);
  if (note) open(note.id); else await newNote(title);
}

/** A [[link]] followed: its note, or a new one with that title. */
export async function follow(title: string) {
  const note = noteTitled(title);
  if (note) open(note.id);
  else if ([...title].length <= rules.MAX_TITLE && !rules.titleProblem(title, [])) await newNote(title);
}

export function choosePlace(place: Place) {
  if (locked()) return;
  clearSearch();
  app.place = place;
}

/** A tag chosen from a note: its notes, with the note still open (the note carries the tag). */
export function showTag(tag: string) {
  clearSearch();
  app.place = { kind: 'tag', tag };
  app.expanded = false;
}

export async function chooseNotebook(id: number) {
  if (locked() || id === app.notebook) return;
  if (unsaved()) await saveNow();
  app.selected = null;
  app.writing = false;
  clearSearch();
  if (app.place) app.place = { kind: 'all' };
  await load(id);
}

export async function toggleBookmark(id: number) {
  const note = noteById(id);
  if (!note) return;
  note.bookmarked = !note.bookmarked;
  wrote();
  try { take(await api.bookmark(id, note.bookmarked)); } catch { note.bookmarked = !note.bookmarked; }
}

export async function deleteNote(id: number) {
  wrote();
  try { await api.deleteNote(id); } catch (failure) { if ((failure as ApiError).status !== 404) return; }
  app.notes = app.notes.filter(n => n.id !== id);
  if (app.selected === id) { app.selected = null; app.writing = false; app.save = 'saved'; }
  const place = app.place;
  if (place?.kind === 'tag' && !allTags().some(t => t.tag === place.tag)) app.place = { kind: 'all' };
}

/** Rename: unsaved text is kept first, then every link to the note and its own leading `# Old` take the new title
 *  (stories/010), so the title line and the heading it stands for never part (decisions/004). */
export async function rename(id: number, title: string) {
  const note = noteById(id);
  const name = title.trim();
  if (!note || name === note.title || titleProblem(name, id) || locked()) return;
  if (app.selected === id && unsaved() && !(await saveNow())) return;
  try {
    wrote();
    const renamed = await api.rename(id, name, noteById(id)!.revision);
    take(renamed);
    await load();
  } catch {
    return;
  }
  const latest = noteById(id);
  if (app.selected === id && latest) beginDraft(latest);
}

/** Done: the title committed (when it is valid and changed), the text kept, back to reading. */
export async function finishWriting() {
  const id = app.selected;
  if (id == null) return;
  const title = app.draftTitle.trim();
  app.writing = false;
  app.fresh = null;
  if (title && title !== noteById(id)?.title && !titleProblem(title, id)) await rename(id, title);
  else await saveNow();
  const note = noteById(id);
  if (note && app.selected === id && !app.writing) beginDraft(note);
}

/** A task ticked where it is, as Reminders' circles are (stories/015). */
export async function toggleTask(id: number, line: number) {
  const note = noteById(id);
  if (!note) return;
  const lines = note.body.split('\n');
  if (!(line in lines)) return;
  lines[line] = lines[line].includes('[ ]') ? lines[line].replace('[ ]', '[x]') : lines[line].replace(/\[[xX]\]/, '[ ]');
  const body = lines.join('\n');
  const before = note.body;
  note.body = body;
  try {
    wrote();
    take(await api.saveNote(id, body, note.revision));
  } catch {
    note.body = before;
    void refresh();
  }
}

export async function addNotebook(name: string) {
  try {
    wrote();
    const notebook = await api.addNotebook(name.trim());
    app.notebooks.push({ ...notebook, count: 0 });
    await chooseNotebook(notebook.id);
  } catch {
    // The name was taken meanwhile: the list shows the one that took it.
    await load();
  }
}

export async function deleteNotebook(id: number) {
  if (app.notebooks.length < 2) return;
  wrote();
  try { await api.deleteNotebook(id); } catch { /* gone already, or the last one */ }
  if (id === app.notebook) { app.selected = null; app.writing = false; await load(app.notebooks.find(n => n.id !== id)?.id ?? null); }
  else await load();
}

// MARK: Sheets

export function openSheet(sheet: Sheet) {
  if (locked()) return;
  app.sheets = [...app.sheets.filter(s => s.kind !== sheet.kind), sheet];
}
/** A sheet is going: it animates away, and leaves the list once gone. */
export function closeSheet(kind: Sheet['kind']) {
  for (const sheet of app.sheets) if (sheet.kind === kind) sheet.closing = true;
}
export function sheetGone(sheet: Sheet) {
  app.sheets = app.sheets.filter(s => s !== sheet);
}
