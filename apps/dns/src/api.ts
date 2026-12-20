// The node's routes (app/main.luau): the board (the server, its settings and the names), the names, the settings, and
// the server's switch, log and Docker where the node offers them (Server.capabilities).
import type { Board, DnsRecord, LogResult } from './types.ts';

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

/** Sends a request and returns the JSON answer, typed by the caller as the endpoint's shape. */
export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The node didn’t answer.'), { status: response.status });
  return data as T;
}

export const readBoard = () => api<Board>('board');
export const addRecord = (record: DnsRecord) => api<DnsRecord>('records', { method: 'POST', body: record });
export const removeRecord = ({ name, address }: DnsRecord) =>
  api<{ removed: number }>('records?' + new URLSearchParams({ name, address }), { method: 'DELETE' });
export const saveSetting = (field: 'port' | 'upstream' | 'log_every', value: string | boolean) =>
  api<Board>('settings/' + field, { method: 'PUT', body: { value } });
export const setServer = (enabled: boolean) => api<Board>('server', { method: 'PUT', body: { enabled } });
export const retryServer = () => api<Board>('server/retry', { method: 'POST' });
export const connectDocker = (address: string) => api<Board>('docker', { method: 'PUT', body: { address } });
export const readLog = () => api<LogResult>('log');
