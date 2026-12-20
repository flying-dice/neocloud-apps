// The backend's API, beside the page (app/main.luau).
export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

/** A failed request: the backend's message, with the HTTP status. */
export type ApiError = Error & { status: number };

/** Sends a request and returns the JSON answer (null for none), typed by the caller as the endpoint's shape. */
export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(data?.error || 'Notes couldn’t be reached.'), { status: response.status }) as ApiError;
  return data as T;
}
