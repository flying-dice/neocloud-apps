// The backend's routes (app/main.luau), beside the page. An ending carries the header a cross-site form can't send and
// the explicit confirmation the backend asks for.
import type { Ending, EndAnswer, MachineReading, Snapshot } from './types.ts';

/** A failed request: the backend's message, its code (the sysinfo module's error kind) and the HTTP status. */
export type ApiError = Error & { status: number; code?: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(new URL('api/' + path, document.baseURI), { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000), ...init });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status, code: data.code }) as ApiError;
  return data as T;
}

export const readProcesses = () => request<Snapshot>('processes');
export const readMachine = () => request<MachineReading>('machine');

/** Ends the program the identity names, and says whether it has exited. */
export const endProcess = (id: string, ending: Ending) => request<EndAnswer>(`processes/${encodeURIComponent(id)}/${ending}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Processes-Request': '1' }, body: JSON.stringify({ confirm: true }),
});
