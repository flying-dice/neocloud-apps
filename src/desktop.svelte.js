// The desktop: the open windows, their layouts and stacking, and the Home Screen behind them.
import { tick } from 'svelte';
import { appOf } from './registry.svelte.js';
import { cascade, clampFloat, isSplit } from './layout.js';
import { appSurface, paintStatus, windowColor } from './surface.js';
import { phone } from './viewport.svelte.js';

const STORE = 'neocloud:desktop';
const PERSISTED = ['id', 'x', 'y', 'w', 'h', 'z', 'mode', 'minimized'];

/**
 * `windows` keeps the order they were opened in, so a window's iframe is never moved in the document (moving one
 * reloads its app); `z` stacks them. Each is { id, x, y, w, h, z, mode, minimized, surface, animating }:
 * mode is float, fullscreen, left, right or a quarter; minimized windows wait, loaded, behind the Home Screen.
 */
export const desktop = $state({
  windows: [],
  zTop: 10,
  stage: { w: 0, h: 0 },
  /** a window is being moved or resized: no iframe takes the pointer meanwhile */
  dragging: false,
  /** where a dragged window will snap, drawn above every window */
  snap: { box: null, shown: false },
  /** the windows are restored and the launcher paints the status bar */
  restored: false,
  /** open window menus: { key, id, target, dismissed }; a dismissed one stays until Framework7 reports its popover closed (forgetMenu) */
  menus: [],
});

/** The elements each window draws, for focus and for looking into its app. Not reactive. */
export const views = new Map();

export const windowOf = (id) => desktop.windows.find((w) => w.id === id);

/** The window in front, if any is out on the desktop. */
export function front() {
  let top;
  for (const w of desktop.windows) if (!w.minimized && (!top || w.z > top.z)) top = w;
  return top;
}

export function save() {
  // Until the registry's first answer restores them, the saved windows are the last visit's: never overwrite them.
  if (!desktop.restored) return;
  const state = desktop.windows.map((w) => Object.fromEntries(PERSISTED.map((key) => [key, w[key]])));
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* no storage */ }
}

/** Put back the windows of the last visit, for apps that are still registered. */
export function restore() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(STORE) || '[]'); } catch { /* none */ }
  for (const w of saved.sort((a, b) => a.z - b.z)) {
    if (!appOf(w.id) || windowOf(w.id)) continue;
    desktop.zTop = Math.max(desktop.zTop, w.z);
    desktop.windows.push(fresh(w));
  }
  desktop.restored = true;
  const top = front();
  if (top) focus(top.id);
  else sync();
}

// A new or restored window: the saved keys it has, over the defaults for the ones it lacks.
const fresh = (w) => ({
  mode: 'float', minimized: false,
  ...Object.fromEntries(PERSISTED.filter((key) => w[key] !== undefined).map((key) => [key, w[key]])),
  surface: '', animating: false,
});

/** After the windows change: remember them, and let the front app colour the status bar once it is drawn. */
async function sync() {
  save();
  await tick();
  syncSurface();
}

export function focus(id) {
  const w = windowOf(id);
  if (!w) return;
  w.minimized = false;
  if (w.z !== desktop.zTop) w.z = ++desktop.zTop;
  sync();
}

/** Open an app, or bring back every window from behind the Home Screen with this one in front. */
export async function open(id, { focusMenu = false } = {}) {
  if (windowOf(id)) {
    for (const w of desktop.windows) w.minimized = false;
  } else {
    if (!appOf(id)) return;
    const { w: W, h: H } = desktop.stage;
    desktop.windows.push(fresh({ id, ...cascade(desktop.windows.length, W, H), z: ++desktop.zTop }));
  }
  focus(id);
  if (focusMenu) {
    await tick();
    views.get(id)?.menu?.focus();
  }
}

export function close(id) {
  const at = desktop.windows.findIndex((w) => w.id === id);
  if (at < 0) return;
  desktop.windows.splice(at, 1);
  views.delete(id);
  const next = front();
  if (next) focus(next.id);
  else sync();
}

/** Every window waits behind the Home Screen, still loaded. Returns the app that was in front. */
export function goHome() {
  const top = front();
  for (const w of desktop.windows) w.minimized = true;
  sync();
  return top?.id;
}

export function setMode(id, mode) {
  const w = windowOf(id);
  if (!w) return;
  w.animating = true;
  // a split takes the other half from whichever window had it
  if (isSplit(mode)) {
    for (const other of desktop.windows) if (other !== w && other.mode === mode) other.mode = 'float';
  }
  w.mode = mode;
  focus(id);
  setTimeout(() => { w.animating = false; }, 260);
}

export function reload(id) {
  const iframe = views.get(id)?.iframe;
  if (iframe) iframe.src = iframe.src;
}

/** Keep a floating window's remembered frame where it is drawn. */
export function settle(w) {
  if (w.mode !== 'float') return;
  Object.assign(w, clampFloat(w, desktop.stage.w, desktop.stage.h));
}

/** Colour the front window's frame and the status bar from the app's own top surface. */
export function syncSurface() {
  const top = front();
  for (const w of desktop.windows) if (w !== top) w.surface = '';
  const color = top ? appSurface(views.get(top.id)?.iframe) : '';
  if (top) top.surface = color;
  // a phone's status bar takes the front app's top colour, the page's background with it; the Home Screen the wallpaper
  paintStatus(top && phone.current ? color || windowColor() : '');
}

/** The app's top colour changes as it navigates (a list's grey, a note's white). */
export function watchApp(iframe) {
  try {
    const later = () => setTimeout(syncSurface, 350);
    iframe.contentDocument.addEventListener('click', later, true);
    iframe.contentDocument.addEventListener('keyup', later, true);
    iframe.contentWindow.addEventListener('popstate', later);
    iframe.contentWindow.addEventListener('hashchange', later);
  } catch { /* another origin */ }
  syncSurface();
}

// ---- window menus ---------------------------------------------------------------------------------------------------

let menuKey = 0;
export function openMenu(id, target) {
  desktop.menus.push({ key: ++menuKey, id, target });
}
export function forgetMenu(key) {
  const at = desktop.menus.findIndex((menu) => menu.key === key);
  if (at >= 0) desktop.menus.splice(at, 1);
}
