// The app's state: the server and the sites from the backend, where the person is (the place, the open site, a
// setting's page), the form and the question being asked. Screens read `app` and call these functions; nothing else
// changes it. The rules are model.ts's.
import { api, type ApiError } from './api.ts';
import { check, dockerAddressError, inputOf, isFilter, parsePort, portError, sameInput } from './model.ts';
import type { Load, PlaceId, Server, SettingPage, Site, SiteForm } from './types.ts';

/** A question in front of everything: removing a site, discarding a form's changes, or a failure to tell. */
export type Alert =
  | { kind: 'remove'; id: number; source: HTMLElement | null }
  | { kind: 'notice'; title: string; message: string };

interface AppState {
  load: Load;
  /** Why this node can't publish sites, shown while `load` is `unavailable` (story 019). */
  unavailable: string;
  server: Server | null;
  sites: Site[];
  /** A refresh after the first load failed: the sites shown are the last known. */
  stale: boolean;
  /** The open place; on a phone null is the places themselves. */
  place: PlaceId | null;
  /** The place whose sites the list shows (on iPad it stays beside Log and Settings). */
  listPlace: PlaceId;
  selected: number | null;
  setting: SettingPage | null;
  query: string;
  form: SiteForm | null;
  alert: Alert | null;
  /** The site being turned on or off, until the server has been rebuilt. */
  changing: number | null;
  /** Another write is being made (add, edit, remove, settings, Try Again). */
  writing: boolean;
  log: { lines: string[] | null; failed: boolean };
  /** One column (a phone, a narrow window). */
  compact: boolean;
  /** iPad: the item column has the whole window. */
  expanded: boolean;
}

const NO_HOSTING = 'This node has no way to publish sites. Whoever runs it can turn hosting on.';

export const app: AppState = $state({
  load: 'loading', unavailable: NO_HOSTING, server: null, sites: [], stale: false,
  place: 'all', listPlace: 'all', selected: null, setting: null, query: '',
  form: null, alert: null, changing: null, writing: false,
  log: { lines: null, failed: false }, compact: true, expanded: false,
});

const messageOf = (error: unknown): string => (error as Error).message;
export const siteById = (id: number | null): Site | undefined => app.sites.find(site => site.id === id);

// A rebuild reported by the node blocks new writes, but polling must continue to see it finish.
const localChange = (): boolean => app.changing !== null || app.writing;

/** A change is being made: nothing else can start (story 006). */
export const inFlight = (): boolean => localChange() || !!app.server?.rebuilding;
/** Add Site: unavailable while a change is made, with 100 sites, or when the node can't host sites. */
export const canAdd = (): boolean => app.load === 'ready' && !inFlight() && app.sites.length < 100;

// ---- Loading ----

/** Reads the server and the sites. A failure before anything loaded fails the page; after, the list says it's stale. */
export async function load(): Promise<void> {
  try {
    const board = await api.board();
    if (localChange()) return;
    app.server = board.server;
    app.sites = board.sites;
    app.unavailable = board.reason || NO_HOSTING;
    app.load = board.hosting === false ? 'unavailable' : 'ready';
    app.stale = false;
    if (app.selected !== null && !siteById(app.selected)) app.selected = null;
  } catch (error) {
    // 501: this node can't publish sites at all, in its own words (story 019).
    if ((error as ApiError).status === 501) {
      Object.assign(app, { load: 'unavailable', unavailable: messageOf(error), server: null, sites: [], selected: null, stale: false });
      return;
    }
    console.warn('Pages didn’t load:', error);
    if (app.load === 'ready') app.stale = true;
    else app.load = 'failed';
  }
}

/** The list keeps up with the server by itself, within about five seconds (requirements NFR). */
export function keepUp(): () => void {
  const timer = setInterval(() => {
    if (document.visibilityState === 'visible' && app.load === 'ready' && !localChange()) void load();
  }, 5000);
  return () => clearInterval(timer);
}

/** Try Again: under a server problem, rebuild the server; otherwise read again. */
export async function tryAgain(): Promise<void> {
  if (app.load === 'failed') app.load = 'loading';
  if (app.load === 'ready' && !app.stale && app.server && (app.server.problem != null || !app.server.current || app.server.state !== 'running' || !app.server.dockerAnswering)) {
    app.writing = true;
    try { app.server = (await api.rebuild()).server; } catch (error) { app.alert = { kind: 'notice', title: 'Couldn’t Restart the Server', message: messageOf(error) }; }
    finally { app.writing = false; }
  }
  await load();
}

// ---- Where the person is ----

export function openPlace(place: PlaceId): void {
  app.place = place;
  app.setting = null;
  if (isFilter(place)) app.listPlace = place;
  // iPad: Log and Settings take the item column, so no site stays open beside them.
  else if (!app.compact) app.selected = null;
  if (place === 'log') void readLog();
}

export function openSite(id: number): void {
  app.selected = id;
  // iPad: a site opened from the list beside Log or Settings takes the item column.
  if (!app.compact && app.place && !isFilter(app.place)) app.place = app.listPlace;
}

/** The back button or the edge swipe uncovered a screen: what was over it is closed. */
export function popped(shown: string | undefined): void {
  if (shown === 'places') { app.place = null; app.selected = null; app.setting = null; }
  if (shown === 'sites') app.selected = null;
  if (shown === 'settings') app.setting = null;
}

// ---- Sites ----

/**
 * Turns a site on or off: saved at once, then the server is rebuilt, and until it answers the site's row and page say
 * it is turning on or off and nothing else can be changed (story 006).
 */
export async function setEnabled(id: number, on: boolean): Promise<void> {
  const site = siteById(id);
  if (!site || inFlight() || site.enabled === on || !app.server) return;
  site.enabled = on;
  app.changing = id;
  app.server.rebuilding = true;
  try {
    const answer = await api.change(id, { enabled: on });
    app.server = answer.server;
    const index = app.sites.findIndex(entry => entry.id === id);
    if (index >= 0) app.sites[index] = answer.site;
  } catch (error) {
    site.enabled = !on;
    app.alert = { kind: 'notice', title: on ? 'Couldn’t Turn On the Site' : 'Couldn’t Turn Off the Site', message: messageOf(error) };
  } finally {
    app.changing = null;
    if (app.server) app.server.rebuilding = false;
  }
  await load();
}

export function askToRemove(id: number, source: HTMLElement | null): void {
  if (!inFlight()) app.alert = { kind: 'remove', id, source };
}

export async function removeSite(id: number): Promise<void> {
  app.alert = null;
  app.writing = true;
  try {
    const answer = await api.remove(id);
    app.server = answer.server;
    app.sites = app.sites.filter(site => site.id !== id);
    if (app.selected === id) app.selected = null;
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Remove the Site', message: messageOf(error) };
  } finally {
    app.writing = false;
  }
  await load();
}

// ---- The form ----

const blankForm = (id: number | null, site?: Site): SiteForm => ({
  id, input: inputOf(site), original: inputOf(site), refusal: null, refused: '', saving: false, discarding: false, closing: false,
});

export function openAdd(): void { if (canAdd()) app.form = blankForm(null); }
export function openEdit(id: number): void {
  const site = siteById(id);
  if (site && !inFlight()) app.form = blankForm(id, site);
}

export const formChanged = (form: SiteForm): boolean => !sameInput(form.input, form.original);

/** The form's one sentence: the node's refusal while the value is as refused, else the first typed problem. */
export function formIssue(form: SiteForm) {
  if (form.refusal && form.input[form.refusal.field] === form.refused) return form.refusal;
  return check(form.input, form.id, app.sites, app.server?.sharedPort ?? 80).issue;
}

export function canSave(form: SiteForm): boolean {
  const { issue, cleaned } = check(form.input, form.id, app.sites, app.server?.sharedPort ?? 80);
  return !form.saving && !inFlight() && !formIssue(form) && !issue && !!cleaned && (form.id === null || formChanged(form));
}

/** Add or Save: the typed checks have passed; the node checks the folder last and can refuse it (decision 004). */
export async function saveForm(): Promise<void> {
  const form = app.form;
  if (!form || !canSave(form)) return;
  const { cleaned } = check(form.input, form.id, app.sites, app.server?.sharedPort ?? 80);
  if (!cleaned) return;
  form.saving = true;
  try {
    const answer = form.id === null ? await api.add(cleaned) : await api.change(form.id, cleaned);
    app.server = answer.server;
    const index = app.sites.findIndex(site => site.id === answer.site.id);
    if (index >= 0) app.sites[index] = answer.site; else app.sites.push(answer.site);
    if (form.id === null) {
      // Added: on, open, and findable (the search cleared, a place that shows it).
      app.query = '';
      if (app.listPlace !== 'all' && app.listPlace !== 'on') openPlace('all');
      openSite(answer.site.id);
    }
    form.closing = true;
  } catch (error) {
    const refusal = error as ApiError;
    const field = refusal.field ?? 'name';
    form.refusal = { field, message: messageOf(error) };
    form.refused = form.input[field];
  } finally {
    form.saving = false;
  }
  void load();
}

/** Cancel (or Escape, or a swipe down): with changes, ask first (story 008). */
export function cancelForm(): void {
  const form = app.form;
  if (!form) return;
  if (formChanged(form)) form.discarding = true; else form.closing = true;
}

// ---- Settings ----

export function openSetting(kind: 'port' | 'docker'): void {
  const server = app.server;
  if (!server) return;
  app.setting = kind === 'port' ? { kind, draft: String(server.sharedPort) }
    : { kind, choice: server.docker ? 'another' : 'this', draft: server.docker ?? '' };
}

export function canSaveSetting(page: SettingPage): boolean {
  const server = app.server;
  if (!server || inFlight()) return false;
  if (page.kind === 'port') {
    const port = parsePort(page.draft);
    return page.draft.trim() !== String(server.sharedPort) && !portError(page.draft, app.sites) && !!port;
  }
  const docker = page.choice === 'this' ? null : page.draft.trim();
  if (docker !== null && (!docker || dockerAddressError(docker))) return false;
  return docker !== server.docker;
}

/** Save in the bar: the value is kept, the server rebuilt, and the page closes (stories 011, 012). */
export async function saveSetting(): Promise<void> {
  const page = app.setting;
  if (!page || !canSaveSetting(page)) return;
  app.writing = true;
  try {
    const answer = await api.settings(page.kind === 'port' ? { sharedPort: Number(page.draft.trim()) }
      : { docker: page.choice === 'this' ? null : page.draft.trim() });
    app.server = answer.server;
    app.setting = null;
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Save the Setting', message: messageOf(error) };
  } finally {
    app.writing = false;
  }
  await load();
}

// ---- The log ----

/** Reads the server's log; a failed read keeps the last text and says so (story 013). */
export async function readLog(): Promise<void> {
  if (app.load === 'unavailable') return; // no server, so no log to ask for
  try {
    const log = await api.log();
    app.log = { lines: log.lines, failed: false };
  } catch {
    app.log = { lines: app.log.lines, failed: true };
  }
}

/** While the log is open it follows the server, every few seconds. */
export function followLog(): () => void {
  const timer = setInterval(() => { if (document.visibilityState === 'visible') void readLog(); }, 3000);
  return () => clearInterval(timer);
}
