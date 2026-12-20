// The shapes the backend (app/main.luau) answers with, and the window's own state.

export interface Folder { id: number; name: string }

/** A note as the board lists it: no text, its title and preview worked out by the backend. Times in ms. */
export interface NoteSummary {
  id: number;
  folder: number;
  title: string;
  preview: string;
  pinned: boolean;
  edited: number;
  deleted: number | null;
}

/** A note read whole. */
export interface Note {
  id: number;
  folder: number;
  text: string;
  pinned: boolean;
  edited: number;
  deleted: number | null;
}

export interface Board { folders: Folder[]; notes: NoteSummary[] }

/** What the notes list shows: every note, one folder's, or the deleted ones. */
export type Place = 'all' | 'deleted' | number;

export interface NoteGroup { title: string; notes: NoteSummary[] }

/** The questions the app asks, one at a time (each the kit's alert). */
export type Alert =
  | { kind: 'new-folder'; name: string }
  | { kind: 'name-taken'; name: string; problem: string }
  | { kind: 'delete-folder'; id: number }
  | { kind: 'delete-forever'; id: number }
  | { kind: 'leave-unsaved'; then: () => void | Promise<void> }
  | { kind: 'notice'; title: string; message: string };

export interface AppState {
  folders: Folder[];
  notes: NoteSummary[];
  loaded: boolean;
  failed: boolean;
  /** The place the list shows; null only on a phone, at Folders. */
  place: Place | null;
  /** The open note, read whole. */
  note: Note | null;
  /** What has been typed into the open note and isn't saved yet. */
  draft: string | null;
  /** The open note's last save failed (story 009). */
  saveFailed: boolean;
  /** A phone's back button took the note away while it held unsaved text: it waits, to come back on Stay. */
  held: boolean;
  query: string;
  /** The search's matches, newest first; null until it answers. */
  results: number[] | null;
  /** One column (a phone, a narrow window) or the split view's columns. */
  compact: boolean;
  /** iPad: the note fills the window (story 015). */
  expanded: boolean;
  alert: Alert | null;
}
