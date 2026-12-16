// The registry: who is on the Home Screen. Apps write their entry under kv://apps/registry (see the README).

const FALLBACK_COLOR = '#8e8e93';

/**
 * `status` is loading until the first answer, then loaded. A first load that fails is failed, or offline when the
 * browser reports no network, until a later load answers. A refresh that fails once loaded keeps the apps and stays
 * loaded.
 */
export const registry = $state({ apps: [], status: 'loading' });

/** The registry has answered at least once. */
export const isLoaded = () => registry.status === 'loaded';

/** A registry request gives up after this long, so a stalled answer never holds later refreshes or Try Again. */
export const REQUEST_TIMEOUT = 10_000;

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

/** One registry request, body included, bounded by REQUEST_TIMEOUT. A failed first load keeps its status meanwhile. */
async function request() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('the registry did not answer in time')), REQUEST_TIMEOUT);
  try {
    const response = await fetch('api/apps', { signal: controller.signal });
    if (!response.ok) throw new Error(`the registry answered ${response.status}`);
    const entries = await response.json();
    registry.apps = entries.map(toApp).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
    registry.status = 'loaded';
  } catch (error) {
    if (!isLoaded()) registry.status = navigator.onLine === false ? 'offline' : 'failed';
    throw controller.signal.aborted ? controller.signal.reason : error;
  } finally {
    clearTimeout(timer);
  }
}

export const appOf = (id) => registry.apps.find((app) => app.id === id);

/** The apps whose title or description contains the query (already lower case). */
export const matching = (query) =>
  registry.apps.filter((app) => (app.title + ' ' + app.description).toLowerCase().includes(query));
