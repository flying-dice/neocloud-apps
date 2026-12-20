// The backend's routes (app/main.luau), beside the app's page: `workspace/…` reaches Docker, `recipes…` the app's own
// recipes. Writes carry the workspace header the backend asks for (a cross-origin write then needs a preflight).

/** A failed request: the backend's sentence (Docker's own words when Docker refused), its status and code. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code = '', readonly body: Record<string, unknown> = {}) { super(message); }
}

export interface ApiOptions { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown }

export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (method !== 'GET') headers.set('X-Workspace-Request', '1');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(new URL('api/' + path, document.baseURI), {
      method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('The node didn’t answer.', 0);
  }
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || 'The request failed.', response.status, data.code ?? '', data);
  return data as T;
}

/** Docker couldn't be reached (story 017), as opposed to the node not answering at all (story 025). */
export const unreachable = (error: unknown): boolean => error instanceof ApiError && error.status === 503 && error.code === 'docker';
export const messageOf = (error: unknown): string => (error as Error)?.message || 'The request failed.';
