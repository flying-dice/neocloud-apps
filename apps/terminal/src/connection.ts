// One session's shell on the host, through the backend's routes (app/main.luau): open it, read its output, send what
// is typed, tell it its size, close it. Output is read by polling from a byte offset; input is queued while the host
// isn't answering and sent when it is back (story 007).
import { exitState, type SessionState } from './session.ts';

const MAX_PENDING_INPUT = 1024 * 1024;
const MAX_WRITE = 2048;
const WAIT_TO_RECONNECT = 900;
const encoder = new TextEncoder();

/** This page's identity: every session it opens is scoped to it (story 018). */
const WINDOW = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

class ReplyError extends Error {
  status: number;
  /** The host's own sentence for why, when it gave one (story 006). */
  said: string | null;
  constructor(status: number, body: { error?: string }) {
    super(body.error ?? 'The request failed.');
    this.status = status;
    this.said = body.error ?? null;
  }
}

const sleep = (delay: number) => new Promise(resolve => setTimeout(resolve, delay));
const bytes = (data: string) => Uint8Array.from(atob(data), char => char.charCodeAt(0));
const statusOf = (error: unknown) => (error instanceof ReplyError ? error.status : 0);

interface OutputReply { data: string; next: number; truncated?: boolean; state: 'running' | 'exited'; exit?: number | null }

/** What the connection tells its session: where it is, and output to draw (resolved once drawn). */
export interface ConnectionView {
  state(state: SessionState): void;
  output(data: Uint8Array): Promise<void>;
}

async function request<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<T> {
  const headers: Record<string, string> = { 'x-window': WINDOW };
  if (body) headers['content-type'] = 'application/json';
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, cache: 'no-store', headers, keepalive,
    body: body ? JSON.stringify(body) : undefined,
    signal: keepalive ? undefined : AbortSignal.timeout(12000),
  });
  const reply = await response.json().catch(() => ({}));
  if (!response.ok) throw new ReplyError(response.status, reply);
  return reply as T;
}

interface Batch { bytes: Uint8Array; length: number }

export class Connection {
  state: SessionState['kind'] = 'starting';
  id: string | null = null;
  #view: ConnectionView;
  #offset = 0;
  #pending: Batch[] = [];
  #pendingBytes = 0;
  #size: { cols: number; rows: number } | null = null;
  #sentSize: { cols: number; rows: number } | null = null;
  #writing = false;
  #generation = 0;

  constructor(view: ConnectionView) {
    this.#view = view;
  }

  #set(state: SessionState) {
    this.state = state.kind;
    this.#view.state(state);
  }

  /** Opens a new shell (story 001), or says why it couldn't (story 006). */
  async start() {
    const generation = ++this.#generation;
    this.#clear();
    this.#set({ kind: 'starting' });
    try {
      const { id } = await request<{ id: string }>('POST', 'session', {});
      if (generation !== this.#generation) { void request('DELETE', 'session/' + id, null, true).catch(() => {}); return; }
      this.#follow(id, generation);
    } catch (error) {
      if (generation !== this.#generation) return;
      // The host's own sentence whenever it gave one, whatever the status (story 006); the connection advice whenever
      // it gave none, whether no answer came or one came without a sentence.
      const reason = error instanceof ReplyError && error.said ? error.said
        : 'The shell couldn’t be started. Check the NeoCloud connection and try again.';
      this.#set({ kind: 'failed', reason });
    }
  }

  /** Follows a shell the host already holds for this window. */
  attach(id: string) {
    this.#follow(id, ++this.#generation);
  }

  #follow(id: string, generation: number) {
    this.id = id;
    this.#offset = 0;
    this.#sentSize = null;
    this.#set({ kind: 'running' });
    void this.#flush();
    void this.#poll(id, generation);
  }

  async #poll(id: string, generation: number) {
    while (generation === this.#generation && (this.state === 'running' || this.state === 'away')) {
      try {
        const result = await request<OutputReply>('GET', `session/${id}/output?after=${this.#offset}`);
        if (generation !== this.#generation) return;
        if (result.truncated) await this.#view.output(encoder.encode('\r\n[Earlier output was lost.]\r\n'));
        if (result.data) await this.#view.output(bytes(result.data));
        if (generation !== this.#generation) return;
        this.#offset = result.next;
        if (result.state === 'exited') {
          this.#clear();
          this.#set(exitState(result.exit));
          return;
        }
        if (this.state === 'away') {
          this.#sentSize = null;
          this.#set({ kind: 'running' });
        }
        void this.#flush();
        await sleep(result.data ? 0 : 120);
      } catch (error) {
        if (generation !== this.#generation) return;
        if ([404, 409].includes(statusOf(error))) {
          // The host no longer has the session: it ended it after 3 minutes without word (story 008).
          this.#clear();
          this.id = null;
          this.#set({ kind: 'timedOut' });
          return;
        }
        if (this.state !== 'away') this.#set({ kind: 'away' });
        await sleep(WAIT_TO_RECONNECT);
      }
    }
  }

  /** Types into the shell; held while the host is away, refused once the queue is full. */
  send(text: string): boolean {
    if (this.state !== 'running' && this.state !== 'away' && this.state !== 'starting') return false;
    const data = encoder.encode(text);
    if (!data.length) return true;
    if (this.#pendingBytes + data.length > MAX_PENDING_INPUT) return false;
    let offset = 0;
    while (offset < data.length) {
      let batch = this.#pending.at(-1);
      if (!batch || batch.length === MAX_WRITE) {
        batch = { bytes: new Uint8Array(MAX_WRITE), length: 0 };
        this.#pending.push(batch);
      }
      const count = Math.min(MAX_WRITE - batch.length, data.length - offset);
      batch.bytes.set(data.subarray(offset, offset + count), batch.length);
      batch.length += count;
      offset += count;
    }
    this.#pendingBytes += data.length;
    void this.#flush();
    return true;
  }

  #clear() {
    this.#pending = [];
    this.#pendingBytes = 0;
  }

  resize(cols: number, rows: number) {
    if (this.#size?.cols === cols && this.#size?.rows === rows) return;
    this.#size = { cols, rows };
    void this.#flush();
  }

  async #flush() {
    if (this.#writing || this.state !== 'running' || !this.id) return;
    this.#writing = true;
    const id = this.id;
    const generation = this.#generation;
    try {
      while (this.state === 'running' && generation === this.#generation) {
        if (this.#size && this.#sentSize !== this.#size) {
          const size = this.#size;
          await request('POST', `session/${id}/resize`, size);
          if (generation !== this.#generation) break;
          this.#sentSize = size;
          continue;
        }
        const batch = this.#pending.shift();
        if (!batch) break;
        const data = batch.bytes.subarray(0, batch.length);
        this.#pendingBytes -= data.length;
        await request('POST', `session/${id}/input`, { data: btoa(String.fromCharCode(...data)) });
      }
    } catch (error) {
      if (generation === this.#generation && ![404, 409, 413].includes(statusOf(error))) this.#set({ kind: 'away' });
    } finally {
      this.#writing = false;
    }
  }

  /** Ends the shell on the host and stops following it. */
  close() {
    this.#generation++;
    this.#clear();
    if (this.id) void request('DELETE', 'session/' + this.id, null, true).catch(() => {});
    this.id = null;
  }
}
