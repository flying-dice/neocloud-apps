// The Home Screen's search, which the desktop also drives (Cmd/Ctrl+K, opening an app, returning Home).
import { tick } from 'svelte';
import { goHome } from './desktop.svelte.js';

/** The search text, and the Searchbar's input once the Home Screen has drawn it. */
export const search = $state({ text: '', field: null });

/** The filter the grid shows: the search text, trimmed and in lower case. */
export const queryOf = (text) => text.trim().toLowerCase();

export function clearSearch() {
  search.text = '';
}

export function focusSearch() {
  search.field?.focus();
}

export function leaveSearch() {
  search.field?.blur();
  clearSearch();
}

export async function openSearch() {
  goHome();
  await tick();   // the Home Screen takes focus once it is no longer inert behind the windows
  focusSearch();
}

/** Back to the Home Screen; from the keyboard, focus the front app's tile, or Search if it has none. */
export async function returnHome(fromKeyboard) {
  const id = goHome();
  if (!fromKeyboard) return;
  await tick();
  const tile = document.querySelector(`.home-app[data-app="${CSS.escape(id ?? '')}"]`);
  (tile ?? search.field)?.focus();
}
