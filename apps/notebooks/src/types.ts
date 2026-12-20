// The backend's shapes (app/main.luau) and the web app's own state.

/** A notebook, with how many notes it holds. */
export interface Notebook { id: number; name: string; count?: number }

/** A note, as the backend stores it: `revision` grows with every change, so a save can tell it is the latest. */
export interface Note {
  id: number;
  notebook_id: number;
  title: string;
  body: string;
  bookmarked: boolean;
  revision: number;
  /** ISO 8601. */
  updated: string;
}

/** GET /api/workspace: the notebooks, the open one, and its notes. */
export interface Workspace { notebook: number; notebooks: Notebook[]; notes: Note[] }

/** A place in the open notebook: what the notes column shows. */
export type Place = { kind: 'all' } | { kind: 'bookmarked' } | { kind: 'graph' } | { kind: 'tag'; tag: string };

/** Whether what the person wrote is kept (stories/002 and 016). */
export type SaveState = 'saved' | 'saving' | 'failed';

/** A question the person answers before anything changes. */
export type Question =
  | { kind: 'delete-note'; id: number }
  | { kind: 'delete-notebook'; id: number };

/** A sheet in front: Go to Note (with what is typed) or New Notebook. */
export type Sheet = { kind: 'goto'; query: string; closing?: boolean } | { kind: 'new-notebook'; closing?: boolean };

/** A group of notes as the list shows them. */
export interface NoteSection { title: string; notes: Note[] }

/** A note that links to another, with the line that mentions it. */
export interface Backlink { note: Note; line: string }

/** A search result: the note, and the line that matched (or its excerpt when only the title did). */
export interface SearchHit { note: Note; line: string; titleMatch: boolean }
