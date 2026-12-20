// The backend's routes (app/main.luau), beside the page: health, the list, add, reveal and remove. Every reply is
// no-store, and no password is ever put in an address: it travels only in a POST body or a reply.

export interface Health {
  status?: string;
  readiness?: string;
  credential_access?: boolean;
  capabilities?: string[];
  reason?: string;
}
export interface Named { service: string; account: string }
export interface List { items: Named[] }

/** A reply the backend gave: its status and its JSON (null when it had none). */
export interface Reply<T> { ok: boolean; status: number; data: T | null; error: string }

const url = (path: string) => new URL('api/' + path, document.baseURI);

async function request<T>(path: string, body?: unknown, timeout = 30000): Promise<Reply<T>> {
  const response = await fetch(url(path), {
    method: body === undefined ? 'GET' : 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(timeout),
    ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  return { ok: response.ok, status: response.status, data, error: typeof data?.error === 'string' ? data.error : '' };
}

export const health = () => request<Health>('health', undefined, 8000);
export const list = () => request<List>('items');
/** Adds an item; with no password, lists one the keychain already holds (story 007). */
export const add = (item: Named & { password: string }) => request<List>('items', item);
export const reveal = (item: Named) => request<{ password: string }>('items/reveal', item);
export const remove = (item: Named) => request<List>('items/remove', item);
