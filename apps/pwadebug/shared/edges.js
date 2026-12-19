// The things iOS may take the colour of its bars from (behind the status bar, and in Safari behind its own bars), each
// set on its own: theme-color, the page background, and fixed bands at the top and bottom edges. Plain JavaScript with
// no imports, like measure.js.

export const COLOURS = [
  { name: 'Red', value: '#ff3b30' },
  { name: 'Orange', value: '#ff9500' },
  { name: 'Green', value: '#34c759' },
  { name: 'Blue', value: '#007aff' },
  { name: 'Grey', value: '#8e8e93' },
  { name: 'White', value: '#ffffff' },
  { name: 'Black', value: '#000000' },
];

/** A theme-color of the tool's own, ahead of every other, so it is the one that applies. */
export function setThemeColor(colour) {
  let meta = document.head.querySelector('meta[name="theme-color"][data-pwadebug]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.setAttribute('data-pwadebug', '');
  }
  meta.content = colour;
  document.head.prepend(meta);
}

export function setPageBackground(colour) {
  document.documentElement.style.backgroundColor = colour;
}

const band = (edge, colour) => {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('data-pwadebug-band', edge);
  // Full width and 12 px: Safari's edge sampling takes a fixed element covering the middle of the edge, at least 90%
  // of the width and over 10 px tall. No taller, so it hides as little of the screen's bars as it can.
  el.style.cssText = `position: fixed; left: 0; width: 100%; height: 12px; ${edge}: 0; background: ${colour}; pointer-events: none; z-index: 2147483647;`;
  return el;
};

/** Shows fixed bands at both edges, or recolours them in place (which iOS may not notice). */
export function showBands(colour) {
  for (const edge of ['top', 'bottom']) {
    const old = document.querySelector(`[data-pwadebug-band="${edge}"]`);
    if (old) old.style.background = colour;
    else document.body.append(band(edge, colour));
  }
}

/** Replaces the bands with new elements in the colour: a fixed element added and removed, which iOS may notice. */
export function replaceBands(colour) {
  for (const edge of ['top', 'bottom']) {
    const old = document.querySelector(`[data-pwadebug-band="${edge}"]`);
    const next = band(edge, colour);
    if (old) old.replaceWith(next); else document.body.append(next);
  }
}

export function removeBands() {
  document.querySelectorAll('[data-pwadebug-band]').forEach(el => el.remove());
}

/** Undoes every change: the tool's theme-color, the page background and the bands. */
export function resetEdges() {
  document.head.querySelector('meta[name="theme-color"][data-pwadebug]')?.remove();
  document.documentElement.style.removeProperty('background-color');
  removeBands();
}
