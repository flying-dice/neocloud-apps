// The backend's shapes (app/main.luau): one reading is GET processes and GET machine. Optional fields are those a node
// may not report; a field that is missing or null is shown as not reported, never as zero.

/** Why the node won't end a program, as its sysinfo module names it (and `zombie`, which the state says). */
export type RefusalCode = 'process_gone' | 'pid_reused' | 'own_process' | 'permission_denied' | 'released' | 'too_soon' | 'zombie' | 'stale';

/** The two ways to end a program, as the routes name them. */
export type Ending = 'terminate' | 'force-terminate';

export interface ProcessRow {
  /** The node's identity for the program: boot, PID and start time. A new program that reuses the PID has another. */
  id: string;
  pid: number;
  ppid?: number | null;
  name: string;
  label?: string;
  user?: string | null;
  /** One letter, as ps gives it. */
  state?: string | null;
  /** A share of one core, in percent; null until it has been measured twice. */
  cpu_percent?: number | null;
  rss_kb?: number | null;
  vsz_kb?: number | null;
  threads?: number | null;
  elapsed_s?: number | null;
  cmdline?: string | null;
  exe?: string | null;
  start_ticks?: number;
  /** The node already knows it can't end this program, and why. */
  refusal?: RefusalCode | null;
}

export interface Snapshot {
  boot_id: string;
  scope?: { all?: boolean; uid?: number; tree?: boolean };
  processes: ProcessRow[];
}

export interface MachineReading {
  boot_id: string;
  hostname?: string | null;
  os?: string | null;
  arch?: string | null;
  kernel?: string | null;
  uptime_s?: number | null;
  cpus?: number | null;
  /** All cores, in percent; null until measured twice. */
  cpu_percent?: number | null;
  /** Each core's use, in percent, where the node reports it. */
  cores?: number[] | null;
  load?: number[] | null;
  mem_total_kb?: number | null;
  mem_available_kb?: number | null;
  swap_total_kb?: number | null;
  swap_used_kb?: number | null;
  disk_total_kb?: number | null;
  disk_used_kb?: number | null;
  rx_bytes_s?: number | null;
  tx_bytes_s?: number | null;
  /** The ways this node can end a program; both when it doesn't say. */
  endings?: Ending[] | null;
}

export interface EndAnswer { ended: boolean }

export type SortKey = 'cpu' | 'memory' | 'pid' | 'name';
/** Seconds between readings; 0 is never. */
export type Interval = 1 | 2 | 5 | 0;
export type Place = 'processes' | 'machine';
export type Part = 'processor' | 'load' | 'memory' | 'swap' | 'disks' | 'network' | 'about';
/** Before the first reading, once one has come, or when none ever has. */
export type Phase = 'loading' | 'ready' | 'unreachable';
