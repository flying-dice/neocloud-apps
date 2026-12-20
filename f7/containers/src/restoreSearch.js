import { f7ready } from 'framework7-svelte/shared/f7.js';

// A search field that moves between the phone toolbar and a wider pane mounts
// again after pageInit. Restore Framework7's clear button for the existing query
// without sending another search event or taking focus from the current pane.
export function restoreSearch(form) {
  const input = form.querySelector('input');
  if (!input?.value) return;
  f7ready(f7 => {
    if (input.isConnected) f7.input.checkEmptyState(input);
  });
}
