// The backend's shapes (app/main.luau) and the app's own state.

/** systemd's words for what a unit is doing (ActiveState, and SubState where it matters). */
export type Active = 'active' | 'activating' | 'deactivating' | 'failed' | 'inactive';

/** A service as the list reads it (GET api/services). An absent field is one the manager didn't report. */
export interface ServiceSummary {
  /** The manager's name for it: `nginx.service` under systemd. */
  unit: string;
  /** false: the manager couldn't read this service; `error` says why. */
  ok: boolean;
  error?: string;
  description?: string;
  active?: Active;
  sub?: string;
  /** The manager's own words about the state ("Up 3 days"). */
  detail?: string;
  /** enabled or disabled; unsupported where the manager can't start it automatically. */
  enabled?: string;
}

/** A service as its page reads it (GET api/services/<unit>): the summary and its definition. */
export interface ServiceRecord extends ServiceSummary {
  program?: string;
  arguments?: string[];
  working_directory?: string;
  /** The environment's variable names only: values can hold passwords and keys (decisions/002). */
  environment?: string[];
  user?: string;
  defined_in?: string;
  /** never, on-failure or always; unsupported where the manager can't keep one. */
  restart_policy?: string;
}

export interface ManagerInfo {
  available: boolean;
  kind?: string;
  /** Whether it starts, stops, changes, registers and unregisters services (decisions/005). Absent: it only reports. */
  changes?: boolean;
  /** Whether it keeps a restart delay for a new service. */
  keeps_delay?: boolean;
}

export interface Inventory {
  manager: ManagerInfo;
  services: ServiceSummary[];
  /** When the machine was read (ISO 8601); the time of the answer where the backend doesn't say. */
  read_at?: string;
}

/** What the new-service request carries (POST api/services). */
export interface Registration {
  label: string;
  program: string;
  arguments: string[];
  description: string;
  working_directory: string;
  /** NAME=value lines, sent once and never read back. */
  environment: string[];
  enabled: 'enabled' | 'disabled';
  restart_policy: Policy;
  restart_delay?: number;
}

export type StateName = 'running' | 'starting' | 'paused' | 'stopping' | 'stopped' | 'failed' | 'unknown';
export type Policy = 'never' | 'on-failure' | 'always';
/** A setting the manager keeps but didn't report, or can't keep at all. */
export type Unset = 'notAvailable' | 'notSupported';

/** A service as the screens show it. */
export interface Service {
  unit: string;
  label: string;
  state: StateName;
  detail: string;
  /** null: not available. */
  description: string | null;
  startsAutomatically: boolean | Unset;
}

export interface Definition {
  restart: Policy | Unset;
  program: string | null;
  arguments: string[] | null;
  workingDirectory: string | null;
  environment: string[] | null;
  runsAs: string | null;
  definedIn: string | null;
}

export type FilterId = 'all' | 'running' | 'stopped' | 'failed' | 'auto';
export type Work = 'starting' | 'stopping' | 'restarting';
export interface Refusal { title: string; message: string }

/** The new-service form's values (stories/007). */
export interface Draft {
  name: string; program: string; arguments: string; description: string; workingDirectory: string; environment: string;
  startsAutomatically: boolean; restart: Policy; delay: string;
}
export type DraftField = 'name' | 'program' | 'arguments' | 'description' | 'workingDirectory' | 'environment' | 'delay';

export interface AppState {
  phase: 'loading' | 'ready' | 'failed' | 'nomanager';
  /** The manager's own sentence when there is none to use. */
  problem: string;
  manager: ManagerInfo;
  services: Service[];
  /** The open service's definition, by label. */
  definitions: Record<string, Definition>;
  /** When the last refresh failed, the time of the readings still shown (stories/011). */
  staleSince: Date | null;
  filter: FilterId;
  query: string;
  /** The open service. */
  selection: string | null;
  /** The open service stays listed after a change until another is chosen (decisions/004). */
  keptListed: string | null;
  /** The open service that went at a refresh: its page says so. */
  removed: string | null;
  work: Record<string, Work>;
  refusal: Refusal | null;
  /** One column (a phone, a narrow window) or the columns side by side. */
  compact: boolean;
  /** A phone: the list is pushed over Filters (it opens there; going back shows Filters). */
  listOpen: boolean;
  /** iPad: the open service fills the window. */
  expanded: boolean;
  /** New Service, while its sheet is up; `closing` while it animates away. */
  register: { draft: Draft; closing: boolean } | null;
  /** The confirmation in front: Unregister, or discarding a touched registration. */
  confirm: 'unregister' | 'discard' | null;
}
