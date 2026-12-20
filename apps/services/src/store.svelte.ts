// The app's state: the machine's services from the backend, the open filter, search and service, the work under way,
// the refusal being told and the new-service form. Screens read `app` and call these functions; nothing else changes it.
import * as api from './api.ts';
import type { ApiError } from './api.ts';
import { NOT_ALLOWED, byName, definitionOf, emptyDraft, failedToStart, filterById, labelOf, lines, matchesSearch, partial, problem, ready, serviceOf, touched } from './model.ts';
import type { AppState, Draft, FilterId, Policy, Service, ServiceRecord, Work } from './types.ts';

export const app: AppState = $state({
  phase: 'loading',
  problem: '',
  manager: { available: true },
  services: [],
  definitions: {},
  staleSince: null,
  filter: 'all',
  query: '',
  selection: null,
  keptListed: null,
  removed: null,
  work: {},
  refusal: null,
  compact: true,
  listOpen: true,
  expanded: false,
  register: null,
  confirm: null,
});

export const serviceByLabel = (label: string | null): Service | undefined => app.services.find(service => service.label === label);
export const changes = (): boolean => app.phase === 'ready' && app.manager.available && !!app.manager.changes;
/** New Service: only where the manager registers services. */
export const canAdd = changes;
export const countIn = (filter: FilterId): number => (app.phase === 'ready' ? app.services.filter(filterById(filter).matches).length : 0);
export const searching = (): boolean => !!app.query.trim();

/** The services the list shows: the filter, then the search, in name order; the open service stays after a change. */
export function visible(): Service[] {
  if (app.phase !== 'ready') return [];
  const filter = filterById(app.filter);
  return app.services.filter(s => s.label === app.keptListed || (filter.matches(s) && matchesSearch(s, app.query))).sort(byName);
}

// ---- Choosing ----

export function choose(label: string | null): void {
  app.keptListed = null;
  app.removed = null;
  app.selection = label;
  if (label) void readDefinition(label);
}

export function chooseFilter(filter: FilterId): void {
  app.keptListed = null;
  app.filter = filter;
  const open = serviceByLabel(app.selection);
  if (open && !filterById(filter).matches(open)) app.selection = null;
}

export function search(text: string): void {
  app.keptListed = null;
  app.query = text;
}

// ---- Reading: every five seconds, on returning to the app and on reconnecting (stories/011) ----

let reading = false;
let lastRead = new Date();

export async function load(): Promise<void> {
  if (reading) return;
  reading = true;
  try {
    const inventory = await api.listServices();
    if (!inventory.manager?.available || !Array.isArray(inventory.services)) throw new Error('The service list was unavailable.');
    app.manager = inventory.manager;
    app.services = inventory.services.map(serviceOf);
    app.phase = 'ready';
    app.staleSince = null;
    lastRead = inventory.read_at ? new Date(inventory.read_at) : new Date();
    // The open service, if it went, is reported rather than recreated.
    const open = app.selection;
    if (open && !serviceByLabel(open)) { app.removed = open; app.keptListed = null; delete app.work[open]; }
    else if (open && !app.work[open]) void readDefinition(open);
  } catch (error) {
    if ((error as ApiError).code === 'service-provider-unavailable') {
      // An answer, not an error: there is nothing to retry.
      app.phase = 'nomanager';
      app.problem = (error as Error).message;
      app.manager = { available: false };
      app.services = [];
    } else if (app.phase === 'ready') {
      // The last readings stay, marked with their time.
      app.staleSince ??= lastRead;
    } else {
      app.phase = 'failed';
    }
  } finally {
    reading = false;
  }
}

export function tryAgain(): void {
  app.phase = 'loading';
  void load();
}

async function readDefinition(label: string): Promise<void> {
  const service = serviceByLabel(label);
  if (!service) return;
  try { put(await api.readService(service.unit)); } catch { /* The page keeps what the list read. */ }
}

/** Starts the readings; returns the function that stops them. */
export function start(): () => void {
  const timer = setInterval(load, 5000);
  const visible = () => { if (!document.hidden) void load(); };
  const online = () => void load();
  document.addEventListener('visibilitychange', visible);
  window.addEventListener('online', online);
  void load();
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', visible); window.removeEventListener('online', online); };
}

/** Puts the machine's answer about a service in the list and on its page. */
function put(record: ServiceRecord): Service {
  const service = serviceOf(record);
  const index = app.services.findIndex(s => s.unit === record.unit);
  if (index >= 0) app.services[index] = service; else app.services.push(service);
  app.definitions[service.label] = definitionOf(record);
  return service;
}

// ---- Changes: each changes only what it names; a refusal changes nothing (stories/005, 006, 010) ----

function refuse(error: unknown, what: string): void {
  const failure = error as ApiError;
  app.refusal = failure.status === 403 ? NOT_ALLOWED
    : failure.status === 422 ? { title: 'Check the Details', message: failure.message }
    : partial(what);
}

/** After a change the open service stays listed, whatever the filter says (decisions/004). */
const changed = (label: string) => { if (label === app.selection) app.keptListed = label; };

const VERBS: Record<Work, ['start' | 'stop' | 'restart', string]> = { starting: ['start', 'Starting'], stopping: ['stop', 'Stopping'], restarting: ['restart', 'Restarting'] };

/** Start, Stop or Restart: the row and page say what is happening until the operating system answers. */
export async function act(work: Work, label: string): Promise<void> {
  const service = serviceByLabel(label);
  if (!changes() || !service || app.work[label]) return;
  app.work[label] = work;
  const [verb, doing] = VERBS[work];
  try {
    const now = put(await api.act(service.unit, verb));
    if (work !== 'stopping' && now.state === 'failed') app.refusal = failedToStart(label);
    changed(label);
  } catch (error) {
    refuse(error, `${doing} ${label}`);
  } finally {
    delete app.work[label];
  }
}

async function configure(label: string, settings: Parameters<typeof api.configure>[1]): Promise<boolean> {
  const service = serviceByLabel(label);
  if (!changes() || !service || app.work[label]) return false;
  try {
    put(await api.configure(service.unit, settings));
    changed(label);
    return true;
  } catch (error) {
    refuse(error, `Changing ${label}`);
    return false;
  }
}

export const setStartsAutomatically = (label: string, on: boolean) => configure(label, { enabled: on ? 'enabled' : 'disabled' });
export const setRestart = (label: string, policy: Policy) => configure(label, { restart_policy: policy });

/** Saves a description. Over 1,000 characters it is refused and the text stays where the person typed it. */
export function setDescription(label: string, text: string): Promise<boolean> {
  if (text.length > 1000) {
    app.refusal = { title: 'Check the Details', message: 'Use 1000 characters or fewer for the description.' };
    return Promise.resolve(false);
  }
  return configure(label, { description: text.trim() });
}

/** Removes a service from the manager; the program it ran is kept (stories/009). */
export async function unregisterOpen(): Promise<void> {
  const service = serviceByLabel(app.selection);
  if (!changes() || !service) return;
  try {
    // Already gone from the machine is what was asked for.
    await api.unregister(service.unit).catch(error => { if ((error as ApiError).status !== 404) throw error; });
    app.services = app.services.filter(s => s.unit !== service.unit);
    delete app.definitions[service.label];
    app.selection = null;
    app.keptListed = null;
  } catch (error) {
    refuse(error, `Unregistering ${service.label}`);
  }
}

// ---- New Service (stories/007, 008) ----

export const taken = (): string[] => app.services.map(s => s.label);
export const draftProblem = (draft: Draft) => problem(draft, taken(), app.manager.keeps_delay !== false);

export function openRegister(): void {
  if (canAdd()) app.register = { draft: emptyDraft(), closing: false };
}
export function closeRegister(): void {
  if (app.register) app.register.closing = true;
}
/** Cancel: a touched form asks first, as Contacts does. */
export function cancelRegister(): void {
  if (app.register && touched(app.register.draft)) app.confirm = 'discard';
  else closeRegister();
}

/** Adds a stopped service and opens it, clearing any filter or search that would hide it. */
export async function submitRegister(): Promise<void> {
  const draft = app.register?.draft;
  if (!draft || !changes() || !ready(draft) || draftProblem(draft)) return;
  const keepsDelay = app.manager.keeps_delay !== false;
  try {
    const record = await api.register({
      label: draft.name.trim(), program: draft.program.trim(), arguments: lines(draft.arguments), description: draft.description,
      working_directory: draft.workingDirectory.trim(), environment: lines(draft.environment),
      enabled: draft.startsAutomatically ? 'enabled' : 'disabled', restart_policy: draft.restart,
      ...(keepsDelay && draft.delay ? { restart_delay: Number(draft.delay) } : {}),
    });
    const added = put(record);
    if (!filterById(app.filter).matches(added)) app.filter = 'all';
    if (!matchesSearch(added, app.query)) app.query = '';
    choose(labelOf(record.unit));
    closeRegister();
  } catch (error) {
    // The refusal shows over the form, and every typed value stays (stories/010).
    refuse(error, `Registering ${draft.name.trim()}`);
  }
}
