// The rules the stories set, as the prototype's model has them (requirements/prototype/Sources/Model.swift): order,
// search, units, durations and the words for each ending and refusal. Plain functions, no DOM.
import type { Ending, Interval, MachineReading, Part, Place, ProcessRow, RefusalCode, SortKey } from './types.ts';

export const SORTS: { id: SortKey; title: string }[] = [
  { id: 'cpu', title: 'CPU' }, { id: 'memory', title: 'Memory' }, { id: 'pid', title: 'PID' }, { id: 'name', title: 'Name' },
];
export const INTERVALS: { id: Interval; title: string }[] = [
  { id: 1, title: 'Every Second' }, { id: 2, title: 'Every 2 Seconds' }, { id: 5, title: 'Every 5 Seconds' }, { id: 0, title: 'Never' },
];
export const sortTitle = (sort: SortKey) => SORTS.find(entry => entry.id === sort)!.title;
export const intervalTitle = (interval: Interval) => INTERVALS.find(entry => entry.id === interval)!.title;

export const PLACES: Record<Place, { title: string; symbol: string }> = {
  processes: { title: 'All Processes', symbol: 'list.bullet' },
  machine: { title: 'This Machine', symbol: 'server.rack' },
};

/** The parts of the machine, each with Settings' white-on-colour tile (stories 011 and 012). */
export const PARTS: Record<Part, { title: string; symbol: string; color: string }> = {
  processor: { title: 'Processor', symbol: 'cpu', color: 'systemBlue' },
  load: { title: 'Load Average', symbol: 'chart.bar', color: 'systemGreen' },
  memory: { title: 'Memory', symbol: 'rectangle.split.3x1', color: 'systemPurple' },
  swap: { title: 'Swap', symbol: 'arrow.2.circlepath', color: 'systemOrange' },
  disks: { title: 'Disks', symbol: 'archivebox', color: 'systemIndigo' },
  network: { title: 'Network', symbol: 'globe', color: 'systemTeal' },
  about: { title: 'About This Machine', symbol: 'info.circle', color: 'systemGray' },
};

const STATES: Record<string, string> = {
  R: 'Running', S: 'Sleeping', I: 'Idle', D: 'Waiting for Disk', W: 'Paging', T: 'Stopped', t: 'Stopped', P: 'Parked',
  Z: 'Zombie', X: 'Exited',
};
export const stateTitle = (state: string | null | undefined) => (state && STATES[state]) || 'Unknown';

export const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const displayName = (proc: ProcessRow) => proc.label || proc.name;
export const memoryBytes = (proc: ProcessRow) => finite(proc.rss_kb) ? proc.rss_kb * 1024 : null;

/** B, KB, MB, GB, at most one decimal, no trailing .0 (story 001). */
export function bytes(value: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let amount = value, unit = 0;
  while (amount >= 1024 && unit < units.length - 1) { amount /= 1024; unit += 1; }
  const rounded = Math.round(amount * 10) / 10;
  const text = rounded >= 100 || rounded === Math.round(rounded) ? String(Math.round(rounded)) : rounded.toFixed(1);
  return `${text} ${units[unit]}`;
}
export const kb = (value: number | null | undefined) => finite(value) ? bytes(value * 1024) : 'Not reported';
export const rate = (value: number) => bytes(Math.trunc(value)) + '/s';
export const percent = (value: number) => value >= 100 || value === Math.round(value) ? `${Math.round(value)}%` : `${value.toFixed(1)}%`;
export const cpuText = (proc: ProcessRow) => finite(proc.cpu_percent) ? percent(proc.cpu_percent) : 'No CPU yet';

/** At most two units, the largest first: "1 day, 6 hours", "10 minutes" (Foundation's full style). */
export function duration(seconds: number): string {
  const units: [number, string][] = [[86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
  let left = Math.max(0, Math.floor(seconds));
  const counts = units.map(([size]) => { const count = Math.floor(left / size); left -= count * size; return count; });
  const first = counts.findIndex(count => count > 0);
  if (first < 0) return '0 seconds';
  return [first, first + 1].filter(index => counts[index] > 0)
    .map(index => `${counts[index]} ${units[index][1]}${counts[index] === 1 ? '' : 's'}`).join(', ');
}

const names = new Intl.Collator(undefined, { sensitivity: 'base' });
/** Busiest, largest, lowest or A to Z; ties keep the lower PID first. No CPU reading yet comes last (stories 001, 003). */
export function sorted(list: ProcessRow[], key: SortKey): ProcessRow[] {
  const order = (a: ProcessRow, b: ProcessRow): number => {
    switch (key) {
      case 'cpu': {
        const x = finite(a.cpu_percent) ? a.cpu_percent : null, y = finite(b.cpu_percent) ? b.cpu_percent : null;
        if (x != null && y != null) return y - x;
        return x != null ? -1 : y != null ? 1 : 0;
      }
      case 'memory': return (b.rss_kb ?? 0) - (a.rss_kb ?? 0);
      case 'pid': return 0;
      case 'name': return names.compare(displayName(a), displayName(b));
    }
  };
  return list.slice().sort((a, b) => order(a, b) || a.pid - b.pid);
}

/** The name contains the text, ignoring case; or the PID starts with the digits (story 002). */
export function matches(proc: ProcessRow, query: string): boolean {
  const text = query.trim();
  if (!text) return true;
  if (/^\d+$/.test(text) && String(proc.pid).startsWith(text)) return true;
  return displayName(proc).toLowerCase().includes(text.toLowerCase());
}

/** The programs to show: matches in order, with the open program kept apart when the search hides it (story 002). */
export function visible(list: ProcessRow[], query: string, sort: SortKey, open: string | null) {
  const rows = sorted(list.filter(proc => matches(proc, query)), sort);
  const hidden = open && !rows.some(proc => proc.id === open) ? list.find(proc => proc.id === open) ?? null : null;
  return { open: hidden, rows };
}

export const children = (proc: ProcessRow, list: ProcessRow[]) => list.filter(other => other.ppid === proc.pid && other.id !== proc.id).sort((a, b) => a.pid - b.pid);

export const endingTitle = (ending: Ending) => ending === 'terminate' ? 'Terminate' : 'Force Terminate';

/** What an ending does, written under it before anything is sent (stories 007 and 008). */
export const explanation = (ending: Ending, proc: ProcessRow) => ending === 'terminate'
  ? `Asks ${displayName(proc)} to quit. It can save its work first, or ignore the request.`
  : `Stops ${displayName(proc)} at once. It can’t save its work, and you can’t undo this.`;

/** The question, naming the program and its PID (stories 007, 008 and 017). */
export const question = (ending: Ending, proc: ProcessRow) => ending === 'terminate'
  ? { title: `Terminate ${displayName(proc)}?`, message: `PID ${proc.pid} is asked to quit. It can save its work first, or ignore the request.` }
  : { title: `Force Terminate ${displayName(proc)}?`, message: `PID ${proc.pid} stops at once. It can’t save its work, and you can’t undo this.` };

export const result = (ending: Ending, proc: ProcessRow) => ending === 'terminate' ? `Asked ${displayName(proc)} to quit.` : `Stopped ${displayName(proc)}.`;

/** Why a program can't be ended, in plain words with no codes (story 010). */
export const REASONS: Record<RefusalCode, string> = {
  process_gone: 'That program has quit.',
  permission_denied: 'This program belongs to a user with more rights than Processes. Ask an administrator to end it.',
  too_soon: 'This program has only just started, so Processes can’t tell it apart from another one yet. Choose it again in a moment.',
  zombie: 'This program has exited, but the program that started it hasn’t cleared it. Only its parent can clear it.',
  own_process: 'Processes runs inside this program, so it can’t stop it.',
  released: 'Processes let go of this choice. Choose the program again to end it.',
  pid_reused: 'Its PID now belongs to another program. Nothing was stopped.',
  stale: 'The last reading failed. Ending is available again after the next good reading.',
};
export const isRefusal = (code: unknown): code is RefusalCode => typeof code === 'string' && code in REASONS;

export const machineEndings = (machine: MachineReading | null): Ending[] =>
  machine?.endings?.length ? (['terminate', 'force-terminate'] as Ending[]).filter(ending => machine.endings!.includes(ending)) : ['terminate', 'force-terminate'];

/** All cores, in percent: the node's figure, or the mean of its cores. */
export function machineCPU(machine: MachineReading): number | null {
  if (finite(machine.cpu_percent)) return machine.cpu_percent;
  const cores = machine.cores?.filter(finite) ?? [];
  return cores.length ? cores.reduce((a, b) => a + b, 0) / cores.length : null;
}

const usedOf = (used: number | null | undefined, total: number | null | undefined) =>
  finite(used) && finite(total) && total > 0 ? { used: used * 1024, total: total * 1024 } : null;
export const memoryUse = (m: MachineReading) => finite(m.mem_total_kb) && finite(m.mem_available_kb) ? usedOf(m.mem_total_kb - m.mem_available_kb, m.mem_total_kb) : null;
export const swapUse = (m: MachineReading) => usedOf(m.swap_used_kb, m.swap_total_kb);
export const diskUse = (m: MachineReading) => usedOf(m.disk_used_kb, m.disk_total_kb);

export interface Summary { value: string; fraction: number | null; detail: string | null }
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** A part's figure on This Machine, how full it is (null: no bar), and a second line for a figure too long to trail. */
export function summary(part: Part, m: MachineReading): Summary {
  const of = (use: { used: number; total: number } | null): Summary => use
    ? { value: `${bytes(use.used)} of ${bytes(use.total)}`, fraction: clamp(use.used / use.total), detail: null }
    : { value: 'Not reported', fraction: null, detail: null };
  switch (part) {
    case 'processor': {
      const cpu = machineCPU(m);
      return cpu == null ? { value: 'Needs two readings', fraction: null, detail: null } : { value: percent(cpu), fraction: clamp(cpu / 100), detail: null };
    }
    case 'load': return { value: m.load?.length && finite(m.load[0]) ? m.load[0].toFixed(2) : 'Not reported', fraction: null, detail: null };
    case 'memory': return of(memoryUse(m));
    case 'swap': return of(swapUse(m));
    case 'disks': return of(diskUse(m));
    case 'network': return finite(m.rx_bytes_s) && finite(m.tx_bytes_s)
      ? { value: '', fraction: null, detail: `${rate(m.rx_bytes_s)} received · ${rate(m.tx_bytes_s)} sent` }
      : { value: 'Not measured yet', fraction: null, detail: null };
    case 'about': return { value: m.hostname || 'Not reported', fraction: null, detail: null };
  }
}

/** A long path broken where iOS breaks it, after each slash: the text, and where a line may end. */
export const pathParts = (text: string) => text.split(/(?<=\/)/);
