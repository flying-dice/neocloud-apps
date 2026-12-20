// What a note is and how the window words it, as the prototype's Store (requirements/prototype/Sources/Model.swift):
// the limits, the title and preview, the list's groups and times, and a new folder's name checks. No state, no DOM.
import type { Folder, NoteGroup, NoteSummary, Place } from './types.ts';

export const LIMIT = 20_000;          // characters a note may hold (story 002)
export const WARN_FROM = 19_000;      // from here the note says how many are used
export const FOLDER_NAME_LIMIT = 60;  // characters a folder's name may have (story 005)
const DAY = 86_400_000;

const segmenter = new Intl.Segmenter();
/** Characters as a person sees them: an accented letter or an emoji is one. */
export const length = (text: string): number => { let n = 0; for (const _ of segmenter.segment(text)) n++; return n; };
export const clip = (text: string, max: number): string => {
  let out = '', n = 0;
  for (const { segment } of segmenter.segment(text)) { if (n++ === max) break; out += segment; }
  return out;
};
export const isBlank = (text: string): boolean => text.trim() === '';

const lines = (text: string) => text.split(/\r\n|[\n\r\u2028\u2029]/).map(line => line.trim()).filter(Boolean);
/** The first line that isn't blank, at most 120 characters, or "New Note" (decision 002). */
export const titleOf = (text: string): string => clip(lines(text)[0] ?? '', 120) || 'New Note';
/** The next line, or "No additional text". */
export const previewOf = (text: string): string => lines(text)[1] ?? 'No additional text';

export const placeTitle = (place: Place, folders: Folder[]): string =>
  place === 'all' ? 'All Notes' : place === 'deleted' ? 'Recently Deleted' : folderName(place, folders);
export const folderName = (id: number, folders: Folder[]): string => folders.find(f => f.id === id)?.name ?? folders[0]?.name ?? 'Notes';

/** The notes a place holds, newest edit first. */
export function notesIn(place: Place, notes: NoteSummary[]): NoteSummary[] {
  return notes.filter(note => place === 'all' ? note.deleted === null : place === 'deleted' ? note.deleted !== null
    : note.deleted === null && note.folder === place).sort((a, b) => b.edited - a.edited);
}

export const count = (n: number): string => n === 1 ? '1 Note' : `${n} Notes`;

// ---- Time, in the person's own locale and time zone ----
const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Whole days from `ms`'s day to today's. */
const daysAgo = (ms: number, now: number) => Math.round((startOfDay(now) - startOfDay(ms)) / DAY);
/** The time as iOS shortens it: no leading zero on the hour ("2:43", "14:05"). */
export const clock = (ms: number): string => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(ms).replace(/^0(?=\d)/, '');
/** "20 December 2026 at 2:41", as iOS's long date with the shortened time. */
export const longDate = (ms: number): string =>
  `${new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).format(ms)} at ${clock(ms)}`;

/** The time a list shows: the clock today, Yesterday, the weekday this week, then the date (story 001). */
export function listTime(ms: number, now: number): string {
  const days = daysAgo(ms, now);
  if (days < 1) return clock(ms);
  if (days === 1) return 'Yesterday';
  if (days <= 6) return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(ms);
  return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(ms);
}

/** Today, Yesterday, Previous 7 Days, Previous 30 Days, then the month (this year) or the year. */
export function groupTitle(ms: number, now: number): string {
  const days = daysAgo(ms, now);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return 'Previous 7 Days';
  if (days <= 30) return 'Previous 30 Days';
  if (new Date(ms).getFullYear() === new Date(now).getFullYear()) return new Intl.DateTimeFormat(undefined, { month: 'long' }).format(ms);
  return String(new Date(ms).getFullYear());
}

/** A list's notes in their groups: Pinned first (but not among the deleted), then by when each was last edited. */
export function groups(list: NoteSummary[], now: number, pinnedFirst = true): NoteGroup[] {
  const out: NoteGroup[] = [];
  const pinned = pinnedFirst ? list.filter(note => note.pinned) : [];
  if (pinned.length) out.push({ title: 'Pinned', notes: pinned });
  for (const note of list) {
    if (pinnedFirst && note.pinned) continue;
    const title = groupTitle(note.edited, now);
    const group = out.find(g => g.title === title);
    if (group) group.notes.push(note); else out.push({ title, notes: [note] });
  }
  return out;
}

/** How much of the limit a note uses, from 19,000 characters (story 002). */
export function usage(text: string): string | null {
  const n = length(text);
  if (n < WARN_FROM) return null;
  const used = `${n.toLocaleString()} of ${LIMIT.toLocaleString()} characters`;
  return n >= LIMIT ? used + '. Text beyond this isn’t kept.' : used;
}

/** Why a new folder's name can't be used, in Files' words (measured on iOS 18.6); null when it can. */
export function nameProblem(raw: string, folders: Folder[]): string | null {
  const name = raw.trim();
  if (!name) return 'A folder needs a name.';
  if (length(name) > FOLDER_NAME_LIMIT) return `A folder’s name can be at most ${FOLDER_NAME_LIMIT} characters.`;
  if (['all notes', 'recently deleted'].includes(name.toLowerCase())) return `The name “${name}” is already taken. Please choose a different name.`;
  const taken = folders.find(folder => folder.name.toLowerCase() === name.toLowerCase());
  if (taken) return `The name “${taken.name}” is already taken. Please choose a different name.`;
  return null;
}
