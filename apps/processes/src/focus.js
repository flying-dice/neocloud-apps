// Where keyboard focus goes when a breakpoint hides the control that had it: a column or the sidebar drawer appears or
// goes away, and the app names the control that takes over (processes.svelte.js).

/** Whether the person can see element and reach it. */
export const isShown = element => !!element?.isConnected && !element.closest('[inert]') && element.getClientRects().length > 0
  && getComputedStyle(element).visibility !== 'hidden';

/** Calls onChange when any breakpoint changes, then moves focus that became hidden to fallback(previous). */
export function keepFocusAcrossBreakpoints(root, { breakpoints, onChange, fallback }) {
  let last = null;
  const remember = event => { if (root.contains(event.target)) last = event.target; };
  const forget = event => { if (event.target === last && event.relatedTarget) last = null; };
  async function changed() {
    const previous = last;
    await onChange();
    // Let the panes lay out before judging what the person can still see.
    await new Promise(requestAnimationFrame);
    if (!previous || !document.hasFocus() || isShown(previous)) return;
    const target = fallback(previous);
    if (isShown(target)) target.focus({ preventScroll: true });
  }
  document.addEventListener('focusin', remember, true);
  document.addEventListener('focusout', forget, true);
  for (const breakpoint of breakpoints) breakpoint.addEventListener('change', changed);
  return () => {
    document.removeEventListener('focusin', remember, true);
    document.removeEventListener('focusout', forget, true);
    for (const breakpoint of breakpoints) breakpoint.removeEventListener('change', changed);
  };
}
