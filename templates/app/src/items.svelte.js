/** The sample items: read on start, and again by Try Again, from the app's Luau API (app/main.luau), relative to the
 *  app's mount. Replace them with the app's own data. */
export const items = $state({
  /** The items once read, or null until a read succeeds: while one is in flight, or after it fails. */
  list: null,
  /** Why the last read failed, or an empty string. It stays while Try Again reads again. */
  problem: '',
  /** Whether a read is in flight. */
  reading: false,
  /** The id of the item open in the detail page, or null. */
  open: null,
});

let pending = null;

export function load() {
  pending ??= (async () => {
    items.reading = true;
    try {
      const response = await fetch('api/items', { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`the server answered ${response.status}`);
      const list = await response.json();
      if (!Array.isArray(list)) throw new Error('the server sent no list');
      items.list = list;
      items.problem = '';
    } catch (error) {
      items.list = null;
      items.problem = `Couldn’t read the items: ${error.message}.`;
    } finally {
      items.reading = false;
      pending = null;
    }
  })();
  return pending;
}

export const find = id => items.list?.find(item => item.id === id);
