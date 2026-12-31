// The backend's API, beside the page (app/main.luau). On NeoCloud every route answers 501 with the reason, since the
// host has no service manager for apps. The changes (start, stop, restart, settings, register, unregister) are the
// routes the change stories need, offered only when the manager says it makes changes (`manager.changes`).
import type { Inventory, Registration, ServiceRecord } from './types.ts';

/** A failed request: the backend's message, its code and the HTTP status. */
export type ApiError = Error & { status: number; code?: string };

async function api<T>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status, code: data.code }) as ApiError;
  return data as T;
}

const unit = (name: string) => 'services/' + encodeURIComponent(name);

export const listServices = () => api<Inventory>('services');
export const readService = (name: string) => api<ServiceRecord>(unit(name));
export const act = (name: string, action: 'start' | 'stop' | 'restart') => api<ServiceRecord>(`${unit(name)}/${action}`, { method: 'POST' });
export const configure = (name: string, settings: { enabled?: 'enabled' | 'disabled'; restart_policy?: string; description?: string }) =>
  api<ServiceRecord>(unit(name), { method: 'PATCH', body: settings });
export const register = (registration: Registration) => api<ServiceRecord>('services', { method: 'POST', body: registration });
export const unregister = (name: string) => api<unknown>(unit(name), { method: 'DELETE' });
