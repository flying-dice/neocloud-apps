// The backend's routes (app/main.luau) as typed functions, beside the page.
import type { Note, Notebook, Workspace } from './types.ts';

/** A failed request: the backend's message, with the HTTP status (0 when it didn't answer). */
export type ApiError = Error & { status: number };

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL('api/' + path, document.baseURI), {
      method, cache: 'no-store', redirect: 'error',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error('VOS didn’t answer.'), { status: 0 }) as ApiError;
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'VOS didn’t answer.'), { status: response.status }) as ApiError;
  return data as T;
}

/** The notebooks, and a notebook's notes (the first notebook's when it is gone or not given). */
export const workspace = (notebook: number | null) => request<Workspace>(notebook ? `workspace/${notebook}` : 'workspace');
export const addNotebook = (name: string) => request<Notebook>('notebooks', 'POST', { name });
export const deleteNotebook = (id: number) => request<void>(`notebooks/${id}`, 'DELETE');
/** A new note: `Untitled` (or the next free `Untitled n`) without a title; with `follow`, the note already called that. */
export const addNote = (notebook: number, title?: string, follow = false) =>
  request<Note>('notes', 'POST', title === undefined ? { notebook_id: notebook } : { notebook_id: notebook, title, follow });
/** Saves the text, if the note is still at `revision` (else 409: it changed somewhere else). */
export const saveNote = (id: number, body: string, revision: number) => request<Note>(`notes/${id}`, 'PATCH', { body, revision });
export const bookmark = (id: number, bookmarked: boolean) => request<Note>(`notes/${id}/bookmark`, 'PATCH', { bookmarked });
/** Renames a note; every link to it in its notebook follows. */
export const rename = (id: number, title: string, revision: number) => request<Note>(`notes/${id}/title`, 'PATCH', { title, revision });
export const deleteNote = (id: number) => request<void>(`notes/${id}`, 'DELETE');
