/**
 * Keyboard focus across the window's breakpoints. When a resize hides the focused control (the phone's Back, the
 * sidebar button, a pane that leaves the stack), focus would fall to the page. After the layout has changed, a control
 * that is still shown keeps focus, and one that went away hands it to the window's choice of control.
 */
const shown = element => element.isConnected && !element.closest('[inert]') && element.getClientRects().length > 0
  && getComputedStyle(element).visibility === 'visible';

export function keepFocusAcrossBreakpoints(workspace, { breakpoints, onChange, fallback }) {
  let last = null;
  let frame;
  let matches = breakpoints.map(query => query.matches);
  const changing = () => frame !== undefined || breakpoints.some((query, index) => query.matches !== matches[index]);

  const focusin = () => {
    const active = document.activeElement;
    last = workspace.contains(active) ? active : null;
  };
  // A control blurred by the person (focus moved on, or it is still shown) is forgotten; one blurred because the layout
  // hid it is remembered. A browser may blur it before it reports the media change.
  const focusout = event => {
    if (event.target === last && (event.relatedTarget || !changing() || shown(last))) last = null;
  };
  const pointerdown = event => {
    if (!event.composedPath().includes(workspace)) last = null;
  };
  const settle = () => {
    frame = undefined;
    matches = breakpoints.map(query => query.matches);
    const previous = last;
    const active = document.activeElement;
    if (!previous || !workspace.isConnected || !document.hasFocus()) return;
    if (active && active !== previous && active !== document.body && active !== document.documentElement) return;
    if (active === previous && shown(previous)) return;
    last = null;
    const target = shown(previous) ? previous : fallback(previous);
    if (target && workspace.contains(target) && shown(target)) target.focus({ preventScroll: true });
  };
  const listeners = breakpoints.map(query => {
    const change = () => {
      if (frame === undefined && last && !last.isConnected) last = null;
      frame ??= requestAnimationFrame(settle);
      onChange?.(query);
    };
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  });
  focusin();
  document.addEventListener('focusin', focusin, true);
  document.addEventListener('focusout', focusout, true);
  document.addEventListener('pointerdown', pointerdown, true);
  return () => {
    document.removeEventListener('focusin', focusin, true);
    document.removeEventListener('focusout', focusout, true);
    document.removeEventListener('pointerdown', pointerdown, true);
    listeners.forEach(remove => remove());
    if (frame !== undefined) cancelAnimationFrame(frame);
  };
}
