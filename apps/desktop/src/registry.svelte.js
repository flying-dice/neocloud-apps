// The registry: who is on the Home Screen. Apps write their entry under kv://apps/registry (see the README).

const FALLBACK_COLOR = '#8e8e93';

export const registry = $state({ apps: [], loaded: false });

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

/** Ask the launcher's API for the registry. Throws when it cannot answer. */
export async function loadApps() {
  const response = await fetch('api/apps');
  if (!response.ok) throw new Error(`the registry answered ${response.status}`);
  const entries = await response.json();
  registry.apps = entries.map(toApp).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
  registry.loaded = true;
}

export const appOf = (id) => registry.apps.find((app) => app.id === id);

/** The apps whose title or description contains the query (already lower case). */
export const matching = (query) =>
  registry.apps.filter((app) => (app.title + ' ' + app.description).toLowerCase().includes(query));
