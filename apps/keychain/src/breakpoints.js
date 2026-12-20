/** Whether the person can see `element` and reach it with the keyboard. */
const shown = element => element.isConnected && !element.closest('[inert]') && element.getClientRects().length > 0
  && getComputedStyle(element).visibility === 'visible';

/**
 * Keep keyboard focus when a breakpoint hides the focused control or its pane (decision 006).
 *
 * The workspace remembers the last control focused inside it. When a breakpoint changes, `onChange` updates the
 * app's state first; after the next frame, if that control is gone or hidden and nothing else took focus, `fallback`
 * names the control that continues it.
 */
export function keepFocusAcrossBreakpoints(workspace, { breakpoints, onChange, fallback }) {
  let last = workspace.contains(document.activeElement) ? document.activeElement : null;
  let frame;

  const remember = event => { last = workspace.contains(event.target) ? event.target : last; };
  // A tap elsewhere is the person's own choice of focus.
  const forget = event => { if (!workspace.contains(event.target)) last = null; };
  const restore = () => {
    frame = undefined;
    const previous = last;
    const active = document.activeElement;
    if (!previous || !document.hasFocus()) return;
    if (active && active !== previous && active !== document.body) return;
    if (active === previous && shown(previous)) return;
    const target = shown(previous) ? previous : fallback(previous);
    if (target && workspace.contains(target) && shown(target)) target.focus({ preventScroll: true });
  };
  const listeners = breakpoints.map(query => {
    const changed = () => {
      onChange?.(query);
      frame ??= requestAnimationFrame(restore);
    };
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  });
  document.addEventListener('focusin', remember, true);
  document.addEventListener('pointerdown', forget, true);
  return () => {
    for (const remove of listeners) remove();
    document.removeEventListener('focusin', remember, true);
    document.removeEventListener('pointerdown', forget, true);
    if (frame !== undefined) cancelAnimationFrame(frame);
  };
}
