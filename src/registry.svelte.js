// The registry: who is on the Home Screen. Apps write their entry under kv://apps/registry (see the README).

const FALLBACK_COLOR = '#8e8e93';

/**
 * `status` is the Home Screen's registry state: loading until the first answer, then loaded, or failed when the first
 * load could not be read (offline when the browser reports no network). A later refresh that fails keeps the apps it
 * already has and stays loaded.
 */
export const registry = $state({ apps: [], loaded: false, status: 'loading', offline: false });

/** One registry entry as the Home Screen draws it, or nothing for an entry without a URL. */
function toApp({ key, value }) {
  if (!value || typeof value.url !== 'string') return null;
  const color = value.color || FALLBACK_COLOR;
  return {
    id: key,
    title: value.title || key,
    url: value.url,
    icon: value.icon || 'app',
    color: CSS.supports('color', color) ? color : FALLBACK_COLOR,
    description: value.description || '',
  };
}

let pending = null;

/**
 * Ask the launcher's API for the registry. Throws when it cannot answer. A request still in flight is shared, so
 * Try Again and the periodic refresh never race two answers onto the Home Screen.
 */
export function loadApps() {
  pending ??= request().finally(() => { pending = null; });
  return pending;
}

async function request() {
  // A retry after a failed first load keeps the failure on screen (Try Again disabled) until it answers.
  try {
    const response = await fetch('api/apps');
    if (!response.ok) throw new Error(`the registry answered ${response.status}`);
    const entries = await response.json();
    registry.apps = entries.map(toApp).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
    registry.loaded = true;
    registry.status = 'loaded';
    registry.offline = false;
  } catch (error) {
    if (!registry.loaded) {
      registry.status = 'failed';
      registry.offline = navigator.onLine === false;
    }
    throw error;
  }
}

export const appOf = (id) => registry.apps.find((app) => app.id === id);

/** The apps whose title or description contains the query (already lower case). */
export const matching = (query) =>
  registry.apps.filter((app) => (app.title + ' ' + app.description).toLowerCase().includes(query));
