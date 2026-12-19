// The backend's API, beside the page (app/main.luau). Writes carry the header that cross-site forms can't send.
export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** The X-Agents-Request header's value on a write: 'chat' unless said. */
  write?: string;
}

/** A failed request: the backend's message, with the HTTP status. */
export type ApiError = Error & { status: number };

/** Sends a request and returns the JSON answer, typed by the caller as the endpoint's shape. */
export async function api<T = unknown>(path: string, { method = 'GET', body, write }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (method !== 'GET') headers.set('X-Agents-Request', write ?? 'chat');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status }) as ApiError;
  return data as T;
}
