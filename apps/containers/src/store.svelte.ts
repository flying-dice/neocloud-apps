// The app's state: what the node's Docker holds, the app's recipes, which place and item are open, and the sheet or
// alert in front. Screens read `app` and call these functions; nothing else changes it.
import { api, ApiError, messageOf, unreachable } from './api.ts';
import {
  allows, byName, copyDraft, createRequest, draftOf, holdsContainers, isStack, isUp, megabytes, count, runState, stackOf,
} from './model.ts';
import type {
  Alert, Capability, ContainerDetail, ContainerRow, DockerInfo, ImageRow, NetworkRow, Page, PlaceId, Pull, Recipe,
  Selection, Sheet, VolumeRow,
} from './types.ts';

interface AppState {
  loaded: boolean;
  /** The node didn't answer (story 025): told apart from Docker being unreachable (story 017). */
  failed: string;
  /** Docker couldn't be reached: its reason. */
  unreachable: string | null;
  /** The host gives apps no Docker at all: why (story 025). Only recipes can be used then. */
  unsupported: string | null;
  docker: DockerInfo;
  containers: ContainerRow[];
  details: Record<string, ContainerDetail | 'gone'>;
  logs: Record<string, string[] | null>;
  images: ImageRow[];
  pulls: Pull[];
  /** A pull the person cancelled (story 023): its row says so until they leave Images or pull again. */
  cancelledPull: string | null;
  volumes: VolumeRow[];
  networks: NetworkRow[];
  recipes: Recipe[];
  /** The open place (null: the places themselves, on a phone) and the item in front, and a page pushed over it. */
  place: PlaceId | null;
  selection: Selection | null;
  page: Page | null;
  /** Containers Docker is starting or stopping at the app's asking (story 005). */
  busy: string[];
  /** What a prune removed (stories 013, 015), said at the foot of the list until the person leaves the place. */
  freed: string | null;
  sheet: Sheet | null;
  alert: Alert | null;
  /** The split view: one column (a phone, a narrow window); on iPad, the item expanded to the whole window. */
  compact: boolean;
  expanded: boolean;
}

export const app: AppState = $state({
  loaded: false, failed: '', unreachable: null, unsupported: null,
  // Everything is taken as shared until the node says otherwise (story 025).
  docker: { version: '', operations: ['list', 'inspect', 'create', 'start', 'stop', 'restart', 'logs', 'images', 'volumes', 'networks', 'build'] },
  containers: [], details: {}, logs: {}, images: [], pulls: [], cancelledPull: null, volumes: [], networks: [], recipes: [],
  place: 'all', selection: null, page: null, busy: [], freed: null, sheet: null, alert: null,
  compact: true, expanded: false,
});

export const can = (capability: Capability): boolean => allows(app.docker.operations, capability);
export const containerById = (id: string | undefined | null): ContainerRow | undefined => app.containers.find(c => c.id === id);
export const containerNamed = (name: string): ContainerRow | undefined => app.containers.find(c => c.name === name);
export const recipeById = (id: number): Recipe | undefined => app.recipes.find(r => r.id === id);
export const stacks = (): string[] => [...new Set(app.containers.map(stackOf).filter((s): s is string => !!s))].sort(byName);
export const containersIn = (place: PlaceId): ContainerRow[] => {
  const all = [...app.containers].sort((a, b) => byName(a.name, b.name));
  return isStack(place) ? all.filter(c => stackOf(c) === place.slice(6)) : all;
};
/** Whether a place is shared by this node's Docker (story 025): images, volumes and networks may not be, and without a
 *  Docker only recipes are there. */
export const shares = (place: PlaceId): boolean => app.unsupported !== null ? place === 'recipes'
  : (place === 'images' || place === 'volumes' || place === 'networks') ? can(place) : true;
/** Whether the place's + is offered (rules 4 and 20): never in a stack (decision 002); recipes are the app's own. */
export const canAdd = (place: PlaceId): boolean => place === 'all' ? can('change') : isStack(place) ? false : place === 'recipes' ? true : shares(place);
export const countIn = (place: PlaceId): number => holdsContainers(place) ? containersIn(place).length
  : place === 'images' ? app.images.length : place === 'volumes' ? app.volumes.length : place === 'networks' ? app.networks.length : app.recipes.length;
/** Whether Docker is starting or stopping it: at the app's asking, or another's (story 020). */
export const busyWith = (row: ContainerRow): 'start' | 'stop' | null => {
  if (row.pending) return row.pending === 'stop' ? 'stop' : isUp(runState(row.state)) && row.pending === 'restart' ? 'stop' : 'start';
  if (app.busy.includes(row.id)) return isUp(runState(row.state)) ? 'stop' : 'start';
  return null;
};

// ---- Loading ----

const sortRecipes = (recipes: Recipe[]) => [...recipes].sort((a, b) => byName(a.name, b.name));

export async function load(): Promise<void> {
  try {
    const info = await api<{ supported?: boolean; reason?: string; operations?: string[];
      docker?: { version?: string; endpoint?: string; address?: string } | null }>('workspace/docker');
    const unsupported = info.supported === false ? info.reason ?? 'This node has no Docker.' : null;
    app.unsupported = unsupported;
    app.docker = { version: info.docker?.version ?? '', endpoint: info.docker?.endpoint, address: info.docker?.address ?? '', operations: info.operations ?? app.docker.operations };
    const [containers, recipes] = await Promise.all([
      unsupported === null ? api<{ containers: ContainerRow[] }>('workspace/containers') : { containers: [] },
      // Without a Docker the recipes are all there is, so a failure to read them is told, not shown as none.
      api<{ recipes: Recipe[] }>('recipes').catch(error => { if (unsupported !== null) throw error; return { recipes: app.recipes }; }),
      loadResources(),
    ]);
    app.containers = containers.containers;
    app.recipes = sortRecipes(recipes.recipes);
    app.unreachable = null;
    app.failed = '';
  } catch (error) {
    if (unreachable(error)) app.unreachable = messageOf(error);
    else app.failed = messageOf(error);
  } finally {
    app.loaded = true;
  }
}

/** Docker's images, volumes and networks, those this node's Docker shares. */
async function loadResources(): Promise<void> {
  await Promise.all([
    can('images') ? api<{ images: ImageRow[]; pulls?: Pull[] }>('workspace/images').then(r => { app.images = r.images; app.pulls = r.pulls ?? []; }) : null,
    can('volumes') ? api<{ volumes: VolumeRow[] }>('workspace/volumes').then(r => { app.volumes = r.volumes; }) : null,
    can('networks') ? api<{ networks: NetworkRow[] }>('workspace/networks').then(r => { app.networks = r.networks; }) : null,
  ]);
}

/** Try Again, after the node didn't answer or Docker couldn't be reached. */
export async function retry(): Promise<void> {
  app.loaded = false; app.failed = ''; app.unreachable = null;
  await load();
}

/** Stay current with Docker (story 020): what others change shows without a refresh. */
export function watch(): () => void {
  const timer = setInterval(async () => {
    if (!app.loaded || app.failed || app.unreachable || app.unsupported !== null || document.hidden) return;
    try {
      const rows = await api<{ containers: ContainerRow[] }>('workspace/containers');
      app.containers = rows.containers;
      if (app.pulls.length) await loadResources();
    } catch { /* the next tick tries again */ }
  }, 5000);
  return () => clearInterval(timer);
}

// ---- Places and items ----

export function openPlace(place: PlaceId | null): void {
  if (place !== app.place) { app.freed = null; app.cancelledPull = null; }
  app.place = place;
  app.selection = null;
  app.page = null;
}

export async function open(selection: Selection): Promise<void> {
  app.selection = selection;
  app.page = null;
  if (selection.kind === 'container') await loadDetail(selection.id);
  if (selection.kind === 'recipe') await loadRecipe(Number(selection.id));
}

export async function loadDetail(id: string): Promise<void> {
  try {
    const { container } = await api<{ container: ContainerDetail }>('workspace/containers/' + id);
    app.details[id] = container;
  } catch (error) {
    // Gone while open (story 020): removed outside Containers.
    if (error instanceof ApiError && error.status === 404) {
      app.details[id] = 'gone';
      app.containers = app.containers.filter(c => c.id !== id);
    }
  }
}

async function loadRecipe(id: number): Promise<void> {
  try {
    const recipe = await api<Recipe>('recipes/' + id);
    replaceRecipe(recipe);
  } catch { /* the list's copy stays */ }
}
const replaceRecipe = (recipe: Recipe) => {
  app.recipes = sortRecipes(app.recipes.some(r => r.id === recipe.id) ? app.recipes.map(r => r.id === recipe.id ? { ...r, ...recipe } : r) : [...app.recipes, recipe]);
};

export async function showLogs(id: string): Promise<void> {
  app.page = { kind: 'logs', id };
  app.logs[id] = app.logs[id] ?? null;
  try {
    const { lines } = await api<{ lines: string[] }>(`workspace/containers/${id}/logs`);
    app.logs[id] = lines;
  } catch (error) {
    app.logs[id] = app.logs[id] ?? [];
    fail('Couldn’t Read the Logs of', id, error);
  }
}

// ---- Acting on containers (story 005): one step, nothing asked; a refusal says why ----

const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart', remove: 'Remove' };
function fail(what: string, id: string, error: unknown): void {
  const name = containerById(id)?.name ?? '';
  app.alert = { kind: 'failure', failure: { title: `${what} “${name}”`, words: messageOf(error) } };
}

async function act(id: string, action: 'start' | 'stop' | 'restart'): Promise<void> {
  if (app.busy.includes(id)) return;
  app.busy = [...app.busy, id];
  try {
    const { container } = await api<{ container: ContainerRow }>(`workspace/containers/${id}/${action}`, { method: 'POST' });
    if (container) app.containers = app.containers.map(c => (c.id === id ? container : c));
    if (app.details[id]) await loadDetail(id);
  } catch (error) {
    fail(`Couldn’t ${VERB[action]}`, id, error);
  } finally {
    app.busy = app.busy.filter(b => b !== id);
  }
}
export function toggle(id: string): Promise<void> {
  const row = containerById(id);
  return act(id, row && isUp(runState(row.state)) ? 'stop' : 'start');
}
export const restart = (id: string): Promise<void> => act(id, 'restart');

export async function removeContainer(id: string, volumes: boolean): Promise<void> {
  app.alert = null;
  try {
    await api(`workspace/containers/${id}${volumes ? '?volumes=1' : ''}`, { method: 'DELETE' });
    app.containers = app.containers.filter(c => c.id !== id);
    if (app.selection?.kind === 'container' && app.selection.id === id) { app.selection = null; app.page = null; }
  } catch (error) {
    fail('Couldn’t Remove', id, error);
  }
}

// ---- Stacks (story 006) ----

export async function stackAction(stack: string, action: 'start' | 'stop' | 'restart'): Promise<void> {
  try {
    await api(`workspace/stacks/${encodeURIComponent(stack)}/${action}`, { method: 'POST' });
  } catch (error) {
    // Stopped part-way: the alert names the container Docker refused, where the stack stopped and what started first.
    const body = error instanceof ApiError ? error.body : {};
    const at = typeof body.container === 'string' ? body.container : stack;
    const started = Array.isArray(body.started) ? (body.started as string[]) : [];
    const before = started.length ? 'Started first: ' + started.map(name => `“${name}”`).join(', ') + '.' : 'Nothing had started.';
    const verb = action === 'start' ? 'Starting' : action === 'stop' ? 'Stopping' : 'Restarting';
    app.alert = { kind: 'failure', failure: { title: `Couldn’t ${VERB[action]} “${at}”`, words: messageOf(error),
      context: typeof body.container === 'string' ? `${verb} “${stack}” stopped at “${at}”. ${before} The rest are as they were.` : undefined } };
  }
  await refreshContainers();
}

export async function removeStack(stack: string): Promise<void> {
  app.alert = null;
  try {
    await api(`workspace/stacks/${encodeURIComponent(stack)}`, { method: 'DELETE' });
    openPlace('all');
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: `Couldn’t Remove “${stack}”`, words: messageOf(error) } };
  }
  await refreshContainers();
  await loadResources().catch(() => {});
}

async function refreshContainers(): Promise<void> {
  try { app.containers = (await api<{ containers: ContainerRow[] }>('workspace/containers')).containers; } catch { /* stays as it was */ }
}

// ---- Images (stories 012, 013, 023), volumes (015), networks (016) ----

export async function pull(reference: string): Promise<void> {
  app.cancelledPull = null;
  try {
    await api('workspace/images/pull', { method: 'POST', body: { reference } });
    app.pulls = [...app.pulls.filter(p => p.reference !== reference), { reference, progress: 0 }];
    openPlace('images');
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: `Couldn’t Pull “${reference}”`, words: messageOf(error) } };
  }
}
export async function cancelPull(reference: string): Promise<void> {
  try {
    await api('workspace/images/pull/cancel', { method: 'POST', body: { reference } });
  } catch { /* it may have finished meanwhile */ }
  app.pulls = app.pulls.filter(p => p.reference !== reference);
  app.cancelledPull = reference;
}

export const dangling = (): ImageRow[] => app.images.filter(image => !image.name && !image.containers.length);
export const unusedVolumes = (): VolumeRow[] => app.volumes.filter(volume => !volume.containers.length);

export async function pruneImages(): Promise<void> {
  app.alert = null;
  try {
    const { freed } = await api<{ freed: number }>('workspace/images/prune', { method: 'POST' });
    app.images = app.images.filter(image => image.name || image.containers.length);
    app.freed = 'Freed ' + megabytes(freed);
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: 'Couldn’t Remove Dangling Images', words: messageOf(error) } };
  }
}
export async function pruneVolumes(): Promise<void> {
  app.alert = null;
  try {
    const { removed } = await api<{ removed: string[] }>('workspace/volumes/prune', { method: 'POST' });
    app.volumes = app.volumes.filter(volume => !removed.includes(volume.name));
    app.freed = 'Removed ' + count(removed.length, 'volume');
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: 'Couldn’t Remove Unused Volumes', words: messageOf(error) } };
  }
}

/** Never while a running container uses it (story 013): say which, with only OK. Otherwise ask. */
export function askRemoveImage(image: ImageRow): void {
  const running = image.containers.find(name => { const c = containerNamed(name); return c && isUp(runState(c.state)); });
  app.alert = running ? { kind: 'refused', title: `Can’t Remove “${image.name ?? ''}”`, message: `“${running}” is running and uses it. Stop the container first.` }
    : { kind: 'remove-image', id: image.id };
}
export function askRemoveVolume(volume: VolumeRow): void {
  app.alert = volume.containers.length ? { kind: 'refused', title: `Can’t Remove “${volume.name}”`, message: `It’s in use by ${volume.containers.join(', ')}. Remove those containers first.` }
    : { kind: 'remove-volume', name: volume.name };
}
export function askRemoveNetwork(network: NetworkRow): void {
  const running = network.containers.find(name => { const c = containerNamed(name); return c && isUp(runState(c.state)); });
  app.alert = running ? { kind: 'refused', title: `Can’t Remove “${network.name}”`, message: `“${running}” is running on it. Stop the container first.` }
    : { kind: 'remove-network', name: network.name };
}

async function removeResource(path: string, title: string, after: () => void): Promise<void> {
  app.alert = null;
  try {
    await api('workspace/' + path, { method: 'DELETE' });
    after();
    app.selection = null;
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title, words: messageOf(error) } };
  }
}
export const removeImage = (id: string) => removeResource('images/' + encodeURIComponent(id), 'Couldn’t Remove the Image', () => { app.images = app.images.filter(i => i.id !== id); });
export const removeVolume = (name: string) => removeResource('volumes/' + encodeURIComponent(name), `Couldn’t Remove “${name}”`, () => { app.volumes = app.volumes.filter(v => v.name !== name); });
export const removeNetwork = (name: string) => removeResource('networks/' + encodeURIComponent(name), `Couldn’t Remove “${name}”`, () => { app.networks = app.networks.filter(n => n.name !== name); });

export async function createVolume(body: { name: string; driver: string; labels: Record<string, string> }): Promise<void> {
  try {
    const { volume } = await api<{ volume: VolumeRow }>('workspace/volumes', { method: 'POST', body });
    app.volumes = [...app.volumes, volume];
    closeSheet();
    app.selection = { kind: 'volume', id: volume.name };
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: `Couldn’t Create “${body.name || 'the volume'}”`, words: messageOf(error) } };
  }
}
export async function createNetwork(body: Record<string, unknown> & { name: string }): Promise<void> {
  try {
    const { network } = await api<{ network: NetworkRow }>('workspace/networks', { method: 'POST', body });
    app.networks = [...app.networks, network];
    closeSheet();
    app.selection = { kind: 'network', id: network.name };
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: `Couldn’t Create “${body.name}”`, words: messageOf(error) } };
  }
}

// ---- Recipes (stories 014, 023) ----

export async function build(id: number): Promise<void> {
  try { replaceRecipe((await api<{ recipe: Recipe }>(`recipes/${id}/build`, { method: 'POST' })).recipe); }
  catch (error) { app.alert = { kind: 'failure', failure: { title: `Couldn’t Build “${recipeById(id)?.name ?? ''}”`, words: messageOf(error) } }; }
}
export async function cancelBuild(id: number): Promise<void> {
  try { replaceRecipe((await api<{ recipe: Recipe }>(`recipes/${id}/build`, { method: 'DELETE' })).recipe); }
  catch (error) { app.alert = { kind: 'failure', failure: { title: 'Couldn’t Cancel the Build', words: messageOf(error) } }; }
}
export async function saveRecipe(): Promise<void> {
  const sheet = app.sheet;
  if (sheet?.kind !== 'recipe') return;
  try {
    const body = { name: sheet.name.trim(), dockerfile: sheet.dockerfile };
    const saved = await api<Recipe>(sheet.id ? 'recipes/' + sheet.id : 'recipes', { method: sheet.id ? 'PUT' : 'POST', body });
    replaceRecipe(saved);
    closeSheet();
    app.selection = { kind: 'recipe', id: String(saved.id) };
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: `Couldn’t Save “${sheet.name}”`, words: messageOf(error) } };
  }
}
export async function removeRecipe(id: number): Promise<void> {
  app.alert = null;
  try {
    await api('recipes/' + id, { method: 'DELETE' });
    app.recipes = app.recipes.filter(r => r.id !== id);
    app.selection = null;
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: 'Couldn’t Remove the Recipe', words: messageOf(error) } };
  }
}

// ---- Sheets ----

export function closeSheet(): void { if (app.sheet) app.sheet.closing = true; }

export function newContainer(image = ''): void {
  const draft = { ...draftOf(null, true), image };
  app.sheet = { kind: 'container', mode: 'create', original: structuredClone(draft), draft };
}
export function editContainer(id: string): void {
  const detail = app.details[id];
  if (!detail || detail === 'gone') return;
  const draft = draftOf(detail, isUp(runState(detail.state)));
  app.sheet = { kind: 'container', mode: 'edit', id, original: structuredClone(draft), draft };
}
export async function duplicateContainer(id: string): Promise<void> {
  if (!app.details[id]) await loadDetail(id);
  const detail = app.details[id];
  if (!detail || detail === 'gone') return;
  const draft = copyDraft(draftOf(detail, false), app.containers.map(c => c.name));
  app.sheet = { kind: 'container', mode: 'duplicate', original: structuredClone(draft), draft };
}
export const formChanged = (): boolean => app.sheet?.kind === 'container' && JSON.stringify(app.sheet.draft) !== JSON.stringify(app.sheet.original);

/** Create, or save an edit (which recreates the container). A name Docker refuses keeps every value (story 007). */
export async function saveContainer(): Promise<void> {
  const sheet = app.sheet;
  if (sheet?.kind !== 'container') return;
  app.alert = null;
  sheet.saving = true;
  try {
    const body = createRequest(sheet.draft);
    const { container } = sheet.mode === 'edit' && sheet.id
      ? await api<{ container: ContainerRow }>('workspace/containers/' + sheet.id, { method: 'PUT', body })
      : await api<{ container: ContainerRow }>('workspace/containers', { method: 'POST', body });
    await refreshContainers();
    if (!app.containers.some(c => c.id === container.id)) app.containers = [...app.containers, container];
    closeSheet();
    // The new container is the one in front, in a list that holds it: a copy made in a stack opens in All Containers.
    if (app.place && !(holdsContainers(app.place) && containersIn(app.place).some(c => c.id === container.id))) openPlace('all');
    delete app.details[container.id];
    await open({ kind: 'container', id: container.id });
  } catch (error) {
    // Over the form, which keeps every value (story 007).
    const name = sheet.draft.name.trim() || sheet.draft.image;
    app.alert = { kind: 'failure', failure: { title: `Couldn’t ${sheet.mode === 'edit' ? 'Save' : 'Create'} “${name}”`, words: messageOf(error) } };
  } finally {
    sheet.saving = false;
  }
}

export async function connect(address: string): Promise<void> {
  try {
    await api('workspace/docker', { method: 'PUT', body: { address } });
    closeSheet();
    await retry();
  } catch (error) {
    app.alert = { kind: 'failure', failure: { title: 'Couldn’t Connect to Docker', words: messageOf(error) } };
  }
}
