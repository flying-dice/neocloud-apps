// The app's rules, with no DOM: readings into services, the filters, the list's order and summary, and the new-service
// form's checks. The prototype's Model.swift, in the backend's shapes.
import type { Definition, Draft, DraftField, FilterId, Policy, Refusal, Service, ServiceRecord, ServiceSummary, StateName, Unset, Work } from './types.ts';

const ACTIVE: Record<string, StateName> = { active: 'running', activating: 'starting', deactivating: 'stopping', failed: 'failed', inactive: 'stopped' };

/** systemd's labels are units without `.service`. */
export const labelOf = (unit: string): string => unit.replace(/\.service$/, '');

export function serviceOf(record: ServiceSummary): Service {
  const state: StateName = !record.ok ? 'unknown'
    : record.sub === 'paused' || record.sub === 'pause-pending' ? 'paused'
    : ACTIVE[record.active ?? ''] ?? 'unknown';
  return {
    unit: record.unit, label: labelOf(record.unit), state,
    detail: record.detail ?? (record.ok ? '' : record.error ?? ''),
    description: typeof record.description === 'string' ? record.description : null,
    startsAutomatically: record.enabled === 'enabled' ? true : record.enabled === 'disabled' ? false
      : record.enabled === 'unsupported' ? 'notSupported' : 'notAvailable',
  };
}

const POLICIES: Policy[] = ['never', 'on-failure', 'always'];
export const POLICY_TITLES: Record<Policy, string> = { never: 'Never', 'on-failure': 'On Failure', always: 'Always' };
export { POLICIES };
const text = (value: string | undefined) => (value ? value : null);

export function definitionOf(record: ServiceRecord): Definition {
  const policy = record.restart_policy as Policy | undefined;
  return {
    restart: policy && POLICIES.includes(policy) ? policy : record.restart_policy === 'unsupported' ? 'notSupported' : 'notAvailable',
    program: text(record.program),
    arguments: Array.isArray(record.arguments) ? record.arguments : null,
    workingDirectory: text(record.working_directory),
    environment: Array.isArray(record.environment) ? record.environment : null,
    runsAs: text(record.user),
    definedIn: text(record.defined_in),
  };
}

export const UNSET: Record<Unset, string> = { notAvailable: 'Not Available', notSupported: 'Not Supported' };

/** The state in words: always shown as a word, never by colour alone (stories/001). */
export const word = (state: StateName): string => state[0].toUpperCase() + state.slice(1);
/** Running, starting and paused services are up: their first action is Stop (stories/005). */
export const isUp = (state: StateName): boolean => state === 'running' || state === 'starting' || state === 'paused';

/** The state's tile: its symbol in white on its colour, beside its word. */
export const TILES: Record<StateName, { symbol: string; color: string }> = {
  running: { symbol: 'play.fill', color: 'systemGreen' },
  starting: { symbol: 'arrow.clockwise', color: 'systemBlue' },
  stopping: { symbol: 'arrow.clockwise', color: 'systemBlue' },
  paused: { symbol: 'pause.fill', color: 'systemOrange' },
  stopped: { symbol: 'square.fill', color: 'systemGray' },
  unknown: { symbol: 'ellipsis', color: 'systemGray' },
  failed: { symbol: 'exclamationmark.triangle.fill', color: 'systemRed' },
};

export const WORK: Record<Work, string> = { starting: 'Starting…', stopping: 'Stopping…', restarting: 'Restarting…' };
export const WAITING = 'Waiting for the operating system';

/** The row's grey line: the state in words with the manager's detail, or the work under way. */
export const stateLine = (service: Service, work?: Work): string =>
  work ? WORK[work] + ' ' + WAITING : service.detail ? word(service.state) + ' · ' + service.detail : word(service.state);

export interface Filter { id: FilterId; title: string; symbol: string; group: number; nothing: string; emptyTitle: string; matches: (service: Service) => boolean }

export const FILTERS: Filter[] = [
  { id: 'all', title: 'All Services', symbol: 'server.rack', group: 0, nothing: 'Services the service manager runs appear here.', emptyTitle: 'No Services',
    matches: () => true },
  // Running includes starting.
  { id: 'running', title: 'Running', symbol: 'play.fill', group: 1, nothing: 'No service is running right now.', emptyTitle: 'No Running Services',
    matches: s => s.state === 'running' || s.state === 'starting' },
  { id: 'stopped', title: 'Stopped', symbol: 'square.fill', group: 1, nothing: 'No service is stopped right now.', emptyTitle: 'No Stopped Services',
    matches: s => s.state === 'stopped' },
  { id: 'failed', title: 'Failed', symbol: 'exclamationmark.triangle', group: 1, nothing: 'No service has failed.', emptyTitle: 'No Failed Services',
    matches: s => s.state === 'failed' },
  // Only those that say so.
  { id: 'auto', title: 'Start Automatically', symbol: 'bolt.fill', group: 2, nothing: 'No service starts automatically.', emptyTitle: 'None Start Automatically',
    matches: s => s.startsAutomatically === true },
];
export const filterById = (id: FilterId): Filter => FILTERS.find(filter => filter.id === id) ?? FILTERS[0];

/** Natural, case-insensitive name order: worker2 before worker10 (stories/001). */
const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export const byName = (a: Service, b: Service): number => names.compare(a.label, b.label);

export const matchesSearch = (service: Service, query: string): boolean => {
  const needle = query.trim().toLocaleLowerCase();
  return !needle || service.label.toLocaleLowerCase().includes(needle) || (service.description ?? '').toLocaleLowerCase().includes(needle);
};

/** The line under the list: how many are running, or how many there are (stories/001). */
export function summary(shown: Service[], filter: FilterId): string {
  if (!shown.length) return 'No services';
  if (filter === 'running' || filter === 'stopped' || filter === 'failed') return shown.length === 1 ? '1 service' : `${shown.length} services`;
  return `${shown.filter(filterById('running').matches).length} running of ${shown.length}`;
}

/** A time as the stale note gives it: 9:38. */
export const clock = (time: Date): string =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(time).replace(/^0(\d)/, '$1');

// ---- Refusals: a change that didn't work, told in the manager's terms (stories/010) ----

export const NOT_ALLOWED: Refusal = { title: 'Not Allowed',
  message: 'The operating system didn’t allow this. Changing a service needs administrator rights, which Services doesn’t raise on its own. Nothing was changed.' };
export const partial = (what: string): Refusal => ({ title: 'Didn’t Work',
  message: `${what} stopped part-way. Part of the change may already have been made: the service shows what the machine has now.` });
export const failedToStart = (label: string): Refusal => ({ title: 'Didn’t Work', message: `${label} started and then stopped straight away. It is now Failed.` });

// ---- New Service (stories/007) ----

export const LIMITS = { label: 200, program: 4000, description: 1000, delay: 86_400 };
export const emptyDraft = (): Draft => ({ name: '', program: '', arguments: '', description: '', workingDirectory: '', environment: '',
  startsAutomatically: false, restart: 'never', delay: '' });
/** Anything typed or changed: Cancel then asks first (stories/008). */
export const touched = (draft: Draft): boolean => JSON.stringify(draft) !== JSON.stringify(emptyDraft());
export const ready = (draft: Draft): boolean => !!draft.name.trim() && !!draft.program.trim();
const isFullPath = (path: string) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path);
export const lines = (text: string): string[] => text.split('\n').map(line => line.trim()).filter(Boolean);

/** The first problem, with the field it is about; null when there is none. A blank field only keeps Add from being chosen. */
export function problem(draft: Draft, taken: string[], keepsDelay: boolean): [DraftField, string] | null {
  const name = draft.name.trim();
  if (name.length > LIMITS.label) return ['name', `Use ${LIMITS.label} characters or fewer.`];
  if (name && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name))
    return ['name', 'Start with a letter or digit, then use letters, digits, “.”, “_” or “-”, like report-mailer.'];
  if (taken.some(label => label.toLowerCase() === name.toLowerCase())) return ['name', `A service called “${name}” is there already.`];
  const program = draft.program.trim();
  if (program && !isFullPath(program)) return ['program', 'Use the program’s full path, like /usr/local/bin/sync.'];
  if (program.length > LIMITS.program) return ['program', `Use ${LIMITS.program} characters or fewer.`];
  if (draft.description.length > LIMITS.description) return ['description', `Use ${LIMITS.description} characters or fewer.`];
  const folder = draft.workingDirectory.trim();
  if (folder && !isFullPath(folder)) return ['workingDirectory', 'Use a folder’s full path, like /var/lib/sync.'];
  if (lines(draft.environment).some(line => !(line.indexOf('=') > 0))) return ['environment', 'Write each variable as NAME=value, one per line.'];
  if (keepsDelay && draft.delay && !(/^\d{1,5}$/.test(draft.delay) && Number(draft.delay) <= LIMITS.delay))
    return ['delay', 'Use a whole number of seconds from 0 to 86,400.'];
  return null;
}
