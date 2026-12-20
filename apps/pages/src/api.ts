// The backend's routes (app/main.luau), beside the page. Writes carry the header cross-site forms can't send.
import type { Board, FieldId, Log, Server, Site, SiteFields } from './types.ts';

/** A refused or failed request: the node's words, the value it is about (`field`), and the HTTP status. */
export type ApiError = Error & { status: number; field?: FieldId };

async function request<T>(path: string, method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const headers = new Headers();
  if (method !== 'GET') headers.set('X-Workspace-Request', '1');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/workspace/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The node didn’t answer.'), { status: response.status, field: data.field }) as ApiError;
  return data as T;
}

export const api = {
  /** The server and every site, in order of name. */
  board: () => request<Board>('sites'),
  /** Adds a site, on. */
  add: (fields: SiteFields) => request<{ site: Site; server: Server }>('sites', 'POST', fields),
  /** Changes a site's values, or turns it on or off; the server is rebuilt before it answers. */
  change: (id: number, fields: Partial<SiteFields> & { enabled?: boolean }) => request<{ site: Site; server: Server }>('sites/' + id, 'PATCH', fields),
  remove: (id: number) => request<{ removed: number; server: Server }>('sites/' + id, 'DELETE'),
  /** The port for hostnames, or which Docker (null: this machine's). */
  settings: (settings: { sharedPort?: number; docker?: string | null }) => request<{ server: Server }>('settings', 'PUT', settings),
  /** Builds the server again from the saved sites and settings (Try Again). */
  rebuild: () => request<{ server: Server }>('server', 'POST', {}),
  log: () => request<Log>('log'),
};
