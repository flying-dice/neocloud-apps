// Whether the on-screen keyboard is open. In Safari the keyboard shrinks only the visual viewport, so comparing it with
// the page's height is enough. An installed iPhone web app shrinks the page itself as well (innerHeight and #app follow
// the keyboard), so the page's current height can't tell: compare with the tallest the page has been at this width.
let full = 0;
let width = 0;

function remember() {
  const height = document.getElementById('app')?.clientHeight || window.innerHeight;
  if (window.innerWidth !== width) {
    // A rotation or a resized window starts again from the page as it is now.
    width = window.innerWidth;
    full = height;
  } else {
    full = Math.max(full, height);
  }
}
remember();
window.addEventListener('resize', remember);
window.visualViewport?.addEventListener('resize', remember);

/** The page's height with no keyboard showing. */
export function fullHeight() {
  remember();
  return full;
}

/** The keyboard (or anything else) covers the bottom of the page, with no pinch zoom. */
export function keyboardShowing(viewport = window.visualViewport) {
  return !!viewport && viewport.scale === 1 && viewport.height < fullHeight() - 1;
}
