// The status bar and a phone window's frame take the front app's own surface.
//
// On a phone the front app fills the screen, so the window's bar and background take the colour at the top of the app
// (a grouped sidebar's grey, a white reading pane). iOS paints an installed web app's status bar in its theme colour and
// may keep the one it started with, so it starts as the wallpaper (or the colour from the last visit) and follows the
// front app where iOS allows.

const WALLPAPER = 'rgb(42, 31, 92)';
const dark = () => matchMedia('(prefers-color-scheme: dark)').matches;
/** A phone window's own colour behind a transparent app: white, or black in the dark appearance. */
export const windowColor = () => (dark() ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)');

const opaque = (color) => color && color !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(color);

/** The first opaque surface under the app's top edge, through shadow roots; '' for another origin or none. */
export function appSurface(iframe) {
  try {
    const doc = iframe?.contentDocument;
    if (!doc?.documentElement) return '';
    iframe.getBoundingClientRect();   // lay out a window just brought back, so its app has a size to look into
    let element = doc.elementFromPoint(doc.documentElement.clientWidth / 2, 1);
    while (element) {
      const color = getComputedStyle(element).backgroundColor;
      if (opaque(color)) return color;
      element = element.parentElement ?? element.getRootNode()?.host;
    }
    // nothing under the edge (a body's margin): the page's own canvas, which the body's background paints
    for (const page of [doc.body, doc.documentElement]) {
      const color = page && getComputedStyle(page).backgroundColor;
      if (opaque(color)) return color;
    }
  } catch { /* another origin: keep the window's own colours */ }
  return '';
}

// A computed colour may be rgb(), color(srgb …), oklch() or lab(). Painting one pixel resolves any of them to sRGB.
let probe;
function isLight(color) {
  probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 })
    .getContext('2d', { willReadFrequently: true });
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return 0.299 * r + 0.587 * g + 0.114 * b >= 150;
}

// iOS re-samples the status bar when the theme colour changes; a one-frame neighbour of the colour makes sure it does.
const neighbour = (color) => color.replace(/(\d+)\)$/, (_, b) => `${Number(b) > 0 ? Number(b) - 1 : 1})`);
function setThemeColor(color) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta || meta.content === color) return;
  meta.content = neighbour(color);
  requestAnimationFrame(() => { meta.content = color; });
}

/**
 * Paint the page behind the launcher and the status bar: the front app's top colour on a phone (`bar`), otherwise the
 * wallpaper. The window menu's ink follows, since an app's appearance can differ from the OS (Calculator in light mode).
 * index.html starts the next visit in the colour remembered here, before the first paint.
 */
export function paintStatus(bar) {
  const root = document.documentElement;
  root.classList.toggle('app-front', Boolean(bar));
  const light = Boolean(bar) && isLight(bar);
  root.toggleAttribute('data-light-surface', light);
  if (bar) {
    root.style.setProperty('--app-ink', light ? '#111' : '#fff');
    root.style.setProperty('--status-surface', bar);
  } else {
    root.style.removeProperty('--app-ink');
    root.style.removeProperty('--status-surface');
  }
  setThemeColor(bar || WALLPAPER);
  try { localStorage.setItem(`neocloud:status-color:${dark() ? 'dark' : 'light'}`, bar); } catch { /* no storage */ }
}
