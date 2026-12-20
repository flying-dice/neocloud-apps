// The backend's routes (app/main.luau), beside the page.
export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

/** A failed request: the backend's sentence, with the HTTP status. */
export type ApiError = Error & { status: number };

/** Sends a request and returns the JSON answer (undefined for 204), typed by the caller as the route's shape. */
export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The node didn’t answer.'), { status: response.status }) as ApiError;
  return data as T;
}
