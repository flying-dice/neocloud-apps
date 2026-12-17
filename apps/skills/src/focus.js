// Where keyboard focus goes when a breakpoint hides the control that had it: a pane appears, goes away or redraws its
// bar, and the app names the control that takes over (skills.svelte.js).

/** Whether the person can see element and reach it. */
export const isShown = element => !!element?.isConnected && !element.closest('[inert]') && element.getClientRects().length > 0
  && getComputedStyle(element).visibility !== 'hidden';

/** Calls onChange when any breakpoint changes, then moves focus that became hidden to fallback(previous, region): the
 *  control that had focus, which may have been redrawn and gone, and the region (matching `regions`) it was in. */
export function keepFocusAcrossBreakpoints(root, { breakpoints, regions, onChange, fallback }) {
  let last = null;
  let region = null;
  const remember = event => {
    if (!root.contains(event.target)) return;
    last = event.target;
    region = last.closest(regions);
  };
  const forget = event => { if (event.target === last && event.relatedTarget) last = region = null; };
  async function changed() {
    const previous = last;
    const previousRegion = region;
    await onChange();
    // Let the panes lay out before judging what the person can still see.
    await new Promise(requestAnimationFrame);
    if (!previous || !document.hasFocus() || isShown(previous)) return;
    const target = fallback(previous, previousRegion);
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
