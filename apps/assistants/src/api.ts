// The registry lives with Chats, which runs the assistants: its API is on this origin, beside this app.
export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

/** Sends a request and returns the JSON answer, typed by the caller as the endpoint's shape. */
export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (method !== 'GET') headers.set('X-Agents-Request', 'registry');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('../chats/api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status });
  return data as T;
}
