// The window's state: the last good reading, what is open, how the programs are ordered and how often they are read
// (decision 002: these belong to the window), and what each ending did. Screens read `app` and call these functions;
// nothing else changes it.
import { endProcess, readMachine, readProcesses, type ApiError } from './api.ts';
import { REASONS, displayName, endingTitle, isRefusal, result } from './model.ts';
import type { Ending, Interval, MachineReading, Part, Phase, Place, ProcessRow, RefusalCode, SortKey } from './types.ts';

/** What the last ending asked of a program did, said where it was asked (stories 007 and 008). */
export interface Question { ending: Ending; id: string; source?: HTMLElement }

export interface Outcome { ending: Ending; ok: boolean; text: string }

interface AppState {
  processes: ProcessRow[];
  machine: MachineReading | null;
  phase: Phase;
  /** The last reading failed: the one before it is still shown (story 013). */
  stale: boolean;
  /** The node's own sentence when it can't give readings at all (story 017); null when it just didn't answer. */
  problem: string | null;
  place: Place | null;
  /** The open program's identity: one per window (story 009). */
  selection: string | null;
  part: Part | null;
  query: string;
  sort: SortKey;
  interval: Interval;
  outcomes: Record<string, Outcome>;
  /** Programs that quit while open: the last copy, kept and marked (story 010). */
  quit: Record<string, ProcessRow>;
  /** The ending waiting for the person's answer. */
  /** The ending waiting for the person's answer, and the row it was asked from (an iPad's popover points at it). */
  confirming: Question | null;
  /** Counts the places chosen: on iPad, choosing one hides the places again. */
  chosen: number;
  ending: boolean;
  /** One column (a phone, a narrow window), or the columns side by side. */
  compact: boolean;
  /** iPad: the open item fills the window. */
  expanded: boolean;
}

export const app: AppState = $state({
  processes: [], machine: null, phase: 'loading', stale: false, problem: null,
  place: 'processes', selection: null, part: null,
  query: '', sort: 'cpu', interval: 2,
  outcomes: {}, quit: {}, confirming: null, chosen: 0, ending: false,
  compact: true, expanded: false,
});

/** The open program: as the last reading has it, or the copy kept when it quit. */
export function openProcess(): ProcessRow | null {
  const id = app.selection;
  if (!id) return null;
  return app.quit[id] ?? app.processes.find(proc => proc.id === id) ?? null;
}
export const byPid = (pid: number | null | undefined) => pid == null ? undefined : app.processes.find(proc => proc.pid === pid);

/** Why the program can't be ended now, if it can't (story 010). */
export function refusal(proc: ProcessRow): RefusalCode | null {
  if (app.quit[proc.id]) return 'process_gone';
  if (app.stale) return 'stale';
  if (proc.refusal) return proc.refusal;
  if (proc.state === 'Z') return 'zombie';
  return null;
}

// ---- Reading ----
let timer: ReturnType<typeof setTimeout> | undefined;
let reading: Promise<void> | null = null;
let again = false;

function schedule() {
  clearTimeout(timer);
  if (!document.hidden && !app.ending && app.interval) timer = setTimeout(refresh, app.interval * 1000);
}

/** Reads the programs and the machine. One reading at a time: asked for during one, it reads again after it (story 004). */
export function refresh(): void {
  clearTimeout(timer);
  if (reading || app.ending) { again = true; return; }
  reading = read().finally(() => {
    reading = null;
    if (again) { again = false; refresh(); } else schedule();
  });
}

async function read() {
  try {
    const [snapshot, machine] = await Promise.all([readProcesses(), readMachine()]);
    if (!Array.isArray(snapshot?.processes)) throw new Error('Not a reading');
    // A program open when it left the reading has quit: it stays shown, marked (story 010).
    const open = openProcess();
    if (open && !app.quit[open.id] && !snapshot.processes.some(proc => proc.id === open.id)) app.quit[open.id] = { ...open, cpu_percent: 0 };
    app.processes = snapshot.processes;
    app.machine = machine;
    app.phase = 'ready';
    app.stale = false;
    app.problem = null;
  } catch (error) {
    console.warn('The reading failed:', error);
    const { code, message } = error as ApiError;
    app.problem = code === 'unsupported' ? message : null;
    // The last good reading stays (story 013); with none, the readings are unavailable.
    if (app.phase === 'ready') app.stale = true; else app.phase = 'unreachable';
  }
}

export function chooseInterval(interval: Interval) { app.interval = interval; schedule(); }
export function chooseSort(sort: SortKey) { app.sort = sort; }

// ---- Opening ----
export function openPlace(place: Place) { app.place = place; app.selection = null; app.part = null; app.expanded = false; app.chosen += 1; }
/** Opens a program; following a parent or child opens it in the same place (decision 005). */
export function openProcessById(id: string) { app.selection = id; app.confirming = null; }
export function openPart(part: Part) { app.part = part; }

// ---- Ending (stories 007, 008 and 009) ----
export function ask(ending: Ending, proc: ProcessRow, source?: HTMLElement) { if (!refusal(proc)) app.confirming = { ending, id: proc.id, source }; }

/** Sends the ending for the exact program it was asked of, by its identity, then reads again. */
export async function answer(choice: Question | null, confirmed: boolean) {
  app.confirming = null;
  const proc = choice && openProcess();
  if (!choice || !confirmed || !proc || proc.id !== choice.id || refusal(proc)) return;
  const { ending } = choice;
  app.ending = true;
  clearTimeout(timer);
  try {
    const { ended } = await endProcess(proc.id, ending);
    app.outcomes[proc.id] = { ending, ok: true,
      text: ending === 'terminate' || ended ? result(ending, proc) : `Told ${displayName(proc)} to stop at once. It hasn’t exited yet.` };
    if (ended) app.quit[proc.id] = { ...proc, cpu_percent: 0 };
  } catch (error) {
    const { code, message } = error as ApiError;
    app.outcomes[proc.id] = { ending, ok: false, text: isRefusal(code) ? REASONS[code] : message || `${endingTitle(ending)} didn’t reach the node.` };
    if (code === 'process_gone') app.quit[proc.id] = { ...proc, cpu_percent: 0 };
  } finally {
    app.ending = false;
    // One reading follows every ending, whatever the rate.
    refresh();
  }
}

export function start() {
  refresh();
  const visibilityChanged = () => { if (document.hidden) clearTimeout(timer); else refresh(); };
  const reconnected = () => { if (!document.hidden) refresh(); };
  document.addEventListener('visibilitychange', visibilityChanged);
  window.addEventListener('online', reconnected);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', visibilityChanged);
    window.removeEventListener('online', reconnected);
  };
}
