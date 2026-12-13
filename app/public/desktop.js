import { appSymbol } from "./uikit.js";

const $ = (selector, root = document) => root.querySelector(selector);
const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const compactViewport = matchMedia("(width < 700px)");
const compact = () => compactViewport.matches;
const STORE = "neocloud:desktop";

// ---- the registry: who is on the Home Screen -------------------------------------------------------------------

let apps = [];      // { id, title, url, icon, color, description }
async function loadApps() {
  try {
    const response = await fetch("api/apps");
    if (!response.ok) throw new Error(`the registry answered ${response.status}`);
    const entries = await response.json();
    apps = entries
      .filter((e) => e.value && typeof e.value.url === "string")
      .map((e) => ({
        id: e.key, title: e.value.title || e.key, url: e.value.url, icon: e.value.icon || "app",
        color: e.value.color || "#8e8e93", description: e.value.description || "",
      }))
      .sort((a, b) => a.title.localeCompare(b.title));
    renderHome();
  } catch (error) {
    notice(`Couldn't load the apps: ${error.message}`);
  }
}
const appOf = (id) => apps.find((a) => a.id === id);
const symbol = (name, size) => `<ui-image-view image="${esc(name)}" point-size="${size}"
  rendering-mode="alwaysOriginal" aria-hidden="true"></ui-image-view>`;

let query = "";
function renderHome() {
  const grid = $(".home-grid");
  const empty = $(".home-empty");
  const shown = apps.filter((a) => (a.title + " " + a.description).toLowerCase().includes(query));
  if (apps.length === 0) {
    grid.replaceChildren();
    empty.innerHTML = `No apps yet. An app appears here when it binds this desktop's
      <code>registry</code> namespace and writes its entry. See the Apps README.`;
    return;
  }
  empty.textContent = shown.length ? "" : `No apps match “${searchField.text.trim()}”.`;
  grid.innerHTML = shown.map((a, i) => `<button type="button" role="listitem" class="home-app" data-app="${esc(a.id)}" data-testid="home-${esc(a.id)}"
          tabindex="${i === 0 ? 0 : -1}" title="${esc(a.description)}"><span class="app-icon">${symbol(appSymbol(a.icon), 32)}</span><span class="label">${esc(a.title)}</span></button>`).join("");
  for (const button of grid.querySelectorAll(".home-app")) {
    const color = appOf(button.dataset.app).color;
    $(".app-icon", button).style.setProperty("--icon", CSS.supports("color", color) ? color : "#8e8e93");
  }
}
$(".home-grid").addEventListener("click", (e) => {
  const button = e.target.closest(".home-app");
  if (button) open(button.dataset.app, e.detail === 0);
});
// arrow keys move between icons; Enter opens
$(".home-grid").addEventListener("keydown", (e) => {
  const buttons = [...document.querySelectorAll(".home-app")];
  const at = buttons.indexOf(document.activeElement);
  if (at < 0) return;
  const nextRow = buttons.findIndex((button) => button.offsetTop !== buttons[0].offsetTop);
  const columns = nextRow < 0 ? buttons.length : nextRow;
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];
  if (!step) return;
  e.preventDefault();
  const next = buttons[Math.min(buttons.length - 1, Math.max(0, at + step))];
  buttons.forEach((b) => (b.tabIndex = -1));
  next.tabIndex = 0;
  next.focus();
});
const searchField = $(".home-search");
const searchClear = $(".search-clear");
const searchEntry = $(".search-entry");
const results = $(".home-results");
const homeScreen = $(".home");
const visualViewport = window.visualViewport;

function filterHome(text) {
  const next = text.trim().toLowerCase();
  if (next && !query) results.style.setProperty("--results-height", `${results.scrollHeight}px`);
  if (!next) results.style.removeProperty("--results-height");
  query = next;
  searchClear.hidden = text.length === 0;
  results.scrollTop = 0;
  renderHome();
}

// iOS may pan the whole document as well as shrinking the visible area when the keyboard opens.
const standalone = matchMedia("(display-mode: standalone)");
function positionSearch() {
  const height = $("#app").clientHeight;
  if (!searchEntry.matches(":focus-within") || visualViewport?.scale !== 1 || visualViewport.height >= height - 1) {
    homeScreen.style.removeProperty("--visual-top");
    homeScreen.style.removeProperty("--visual-bottom");
    return;
  }
  const top = standalone.matches ? visualViewport.pageTop : visualViewport.offsetTop;
  const bottom = Math.max(0, height - visualViewport.height - top);
  homeScreen.style.setProperty("--visual-top", `${top}px`);
  homeScreen.style.setProperty("--visual-bottom", `${bottom}px`);
}
visualViewport?.addEventListener("resize", positionSearch);
visualViewport?.addEventListener("scroll", positionSearch);
window.addEventListener("scroll", positionSearch);
searchEntry.addEventListener("focusin", positionSearch);
searchEntry.addEventListener("focusout", () => queueMicrotask(positionSearch));
searchField.addEventListener("click", () => searchField.becomeFirstResponder());

function openSearch() {
  goHome();
  searchField.becomeFirstResponder();
}

function clearSearch() {
  searchField.text = "";
  filterHome("");
}

searchField.addEventListener("editingChanged", (e) => filterHome(e.detail.text));
searchField.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  // Consume Enter before UIKit handles it so it cannot activate the newly focused window button.
  e.stopPropagation();
  if (e.isComposing) return;
  e.preventDefault();
  const first = $(".home-app");
  if (first) open(first.dataset.app, true);
}, { capture: true });
homeScreen.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !searchField.text) return;
  e.preventDefault();
  clearSearch();
  searchField.becomeFirstResponder();
});
searchClear.addEventListener("click", () => {
  clearSearch();
  searchField.becomeFirstResponder();
});
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
});

// ---- windows ---------------------------------------------------------------------------------------------------

// id → { id, x, y, w, h, z, mode: "float" | "fullscreen" | "left" | "right", minimized (waiting behind the Home Screen), el }
const windows = new Map();
let zTop = 10;
const stage = $(".stage");
const bounds = () => ({ w: stage.clientWidth, h: stage.clientHeight });

function save() {
  const state = [...windows.values()].map(({ el, ...w }) => w);
  localStorage.setItem(STORE, JSON.stringify(state));
}

function open(id, focusMenu) {
  searchField.resignFirstResponder();
  if (searchField.text) clearSearch();
  const existing = windows.get(id);
  // an open app's icon brings back every window from behind the Home Screen, this one in front
  if (existing) {
    for (const w of windows.values()) { w.minimized = false; place(w); }
    focus(id);
    if (focusMenu) $(".window-menu", existing.el).focus();
    return;
  }
  const app = appOf(id);
  if (!app) return;
  const { w: W, h: H } = bounds();
  const n = windows.size;
  const w = { id, w: Math.min(900, W - 80), h: Math.min(640, H - 60), z: ++zTop, mode: "float", minimized: false };
  const margin = 10;
  w.x = Math.min(W - w.w - margin, Math.max(margin, (W - w.w) / 2 + n * 28 - 40));
  w.y = Math.min(H - w.h - margin, Math.max(margin, (H - w.h) / 2 + n * 24 - 20));
  create(w);
  focus(id);
  if (focusMenu) $(".window-menu", w.el).focus();
}

function create(w) {
  const app = appOf(w.id);
  const el = document.createElement("article");
  el.className = "window";
  el.dataset.testid = `window-${w.id}`;
  el.setAttribute("aria-label", app ? app.title : w.id);
  el.innerHTML = `
    <header class="grabber">
      <button type="button" class="window-menu" aria-label="${esc(app ? app.title : w.id)}: window menu" aria-haspopup="menu" aria-expanded="false">${symbol("ellipsis", 20)}</button>
    </header>
    <iframe src="${esc(app ? app.url : "about:blank")}" title="${esc(app ? app.title : w.id)}"
      allow="clipboard-read; clipboard-write; fullscreen" referrerpolicy="same-origin"></iframe>
    <div class="resize" aria-hidden="true"></div>`;
  w.el = el;
  windows.set(w.id, w);
  stage.appendChild(el);
  el.addEventListener("pointerdown", () => focus(w.id), true);
  $(".window-menu", el).addEventListener("click", (e) => { e.stopPropagation(); menu(w.id, e.currentTarget); });
  $(".grabber", el).addEventListener("dblclick", (e) => { if (!e.target.closest(".window-menu")) setMode(w.id, w.mode === "fullscreen" ? "float" : "fullscreen"); });
  $("iframe", el).addEventListener("load", (e) => watchApp(e.currentTarget));
  drag($(".grabber", el), w, "move");
  drag($(".resize", el), w, "resize");
  place(w);
}

/**
 * Where a snapped window goes: full screen, a half, or a quarter of the stage, with room at the bottom for the home
 * bar. `null` for a floating window.
 */
function snapBox(mode, W, H) {
  const gap = 10, top = gap, homeBand = 36, h = H - top - homeBand, halfW = W / 2 - gap * 1.5, halfH = h / 2 - gap / 2;
  const right = W / 2 + gap / 2, lower = top + halfH + gap;
  switch (mode) {
    case "fullscreen": return { x: gap, y: top, w: W - 2 * gap, h };
    case "left": return { x: gap, y: top, w: halfW, h };
    case "right": return { x: right, y: top, w: halfW, h };
    case "top-left": return { x: gap, y: top, w: halfW, h: halfH };
    case "bottom-left": return { x: gap, y: lower, w: halfW, h: halfH };
    case "top-right": return { x: right, y: top, w: halfW, h: halfH };
    case "bottom-right": return { x: right, y: lower, w: halfW, h: halfH };
    default: return null;
  }
}

/**
 * The snap zone under the pointer while a window is dragged (stage coordinates): the top edge is full screen, the
 * left and right edges a half, and the corners (the ends of each edge) a quarter.
 */
function zoneAt(x, y, W, H) {
  const edge = 24, corner = Math.min(140, H / 4, W / 4);
  const nearLeft = x <= edge, nearRight = x >= W - edge, nearTop = y <= edge, nearBottom = y >= H - edge;
  if (nearLeft || nearRight) {
    const side = nearLeft ? "left" : "right";
    if (y < corner) return `top-${side}`;
    if (y > H - corner) return `bottom-${side}`;
    return side;
  }
  if (nearTop) return x < corner ? "top-left" : x > W - corner ? "top-right" : "fullscreen";
  if (nearBottom && (x < corner || x > W - corner)) return x < corner ? "bottom-left" : "bottom-right";
  return null;
}

/** Put a window where its state says, clamped to the stage. */
function place(w) {
  const { w: W, h: H } = bounds();
  const el = w.el;
  el.classList.toggle("minimized", w.minimized);
  el.classList.toggle("fullscreen", w.mode === "fullscreen");
  el.classList.toggle("split", w.mode !== "float" && w.mode !== "fullscreen");
  // On a phone the front app fills the whole screen, edge to edge like an iPhone app: its bar reaches up under the
  // status bar and the app runs down to the bottom edge, with no launcher controls over it.
  let box = compact() ? { x: 0, y: 0, w: W, h: H } : snapBox(w.mode, W, H);
  if (!box) {
    w.w = Math.min(Math.max(320, w.w), W);
    w.h = Math.min(Math.max(240, w.h), H);
    w.x = Math.min(Math.max(-w.w + 120, w.x), W - 120);
    w.y = Math.min(Math.max(0, w.y), H - 40);
    box = { x: w.x, y: w.y, w: w.w, h: w.h };
  }
  Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, zIndex: w.z });
}

function placeWindows() {
  for (const w of windows.values()) place(w);
}

function focus(id) {
  const w = windows.get(id);
  if (!w) return;
  w.minimized = false;
  w.z = ++zTop;
  for (const other of windows.values()) other.el.classList.toggle("front", other === w);
  place(w);
  sync();
}

// ---- the status bar and a phone window's frame take the front app's own surface ---------------------------------------
// On a phone the front app fills the screen, so the window's bar and background take the colour at the top of the app
// (a grouped sidebar's grey, a white reading pane). iOS paints an installed web app's status bar in its theme colour and
// may keep the one it started with, so that starts as the apps' grouped surface and follows the app where iOS allows.
const themeColor = document.querySelector('meta[name="theme-color"]');
const WALLPAPER = "rgb(42, 31, 92)";
const appearance = () => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
// iOS re-samples the status bar when the theme colour changes; a one-frame neighbour of the colour makes sure it does
const neighbour = (color) => color.replace(/(\d+)\)$/, (_, b) => `${Number(b) > 0 ? Number(b) - 1 : 1})`);
function setStatusColor(color) {
  if (themeColor.content === color) return;
  themeColor.content = neighbour(color);
  requestAnimationFrame(() => { themeColor.content = color; });
}
const opaque = (color) => color && color !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(color);
// A computed colour may be rgb(), color(srgb …), oklch() or lab(). Painting one pixel resolves any of them to sRGB.
const colorProbe = Object.assign(document.createElement("canvas"), { width: 1, height: 1 })
  .getContext("2d", { willReadFrequently: true });
function isLight(color) {
  colorProbe.clearRect(0, 0, 1, 1);
  colorProbe.fillStyle = color;
  colorProbe.fillRect(0, 0, 1, 1);
  const [r, g, b] = colorProbe.getImageData(0, 0, 1, 1).data;
  return 0.299 * r + 0.587 * g + 0.114 * b >= 150;
}
function appSurface(w) {
  try {
    const iframe = w.el.querySelector("iframe");
    const doc = iframe.contentDocument;
    if (!doc?.documentElement) return "";
    iframe.getBoundingClientRect();   // lay out a window just brought back, so its app has a size to look into
    // the first opaque surface under the app's top edge, through shadow roots
    let el = doc.elementFromPoint(doc.documentElement.clientWidth / 2, 1);
    while (el) {
      const color = getComputedStyle(el).backgroundColor;
      if (opaque(color)) return color;
      el = el.parentElement ?? el.getRootNode()?.host;
    }
    // nothing under the edge (a body's margin): the page's own canvas, which the body's background paints
    for (const page of [doc.body, doc.documentElement]) {
      const color = page && getComputedStyle(page).backgroundColor;
      if (opaque(color)) return color;
    }
    return "";
  } catch { /* another origin: keep the window's own colours */ }
  return "";
}
function syncSurface() {
  const top = front();
  for (const w of windows.values()) if (w !== top) w.el.style.removeProperty("--app-surface");
  const color = top ? appSurface(top) : "";
  if (top && color) top.el.style.setProperty("--app-surface", color);
  else top?.el.style.removeProperty("--app-surface");
  // a phone's status bar takes the front app's top colour, the page's background with it; the Home Screen the wallpaper
  const bar = top && compact() ? getComputedStyle(top.el.querySelector(".grabber")).backgroundColor : "";
  const root = document.documentElement;
  root.classList.toggle("app-front", Boolean(bar));
  // App appearance can differ from the OS (for example Calculator in light mode).
  const light = Boolean(bar) && isLight(bar);
  root.toggleAttribute("data-light-surface", light);
  if (bar) root.style.setProperty("--app-ink", light ? "#111" : "#fff");
  else root.style.removeProperty("--app-ink");
  if (bar) root.style.setProperty("--status-surface", bar);
  else root.style.removeProperty("--status-surface");
  setStatusColor(bar || WALLPAPER);
  try { localStorage.setItem(`neocloud:status-color:${appearance()}`, bar); } catch { /* no storage */ }
}
// the app's top colour changes as it navigates (a list's grey, a note's white)
function watchApp(iframe) {
  try {
    const later = () => setTimeout(syncSurface, 350);
    iframe.contentDocument.addEventListener("click", later, true);
    iframe.contentDocument.addEventListener("keyup", later, true);
    iframe.contentWindow.addEventListener("popstate", later);
    iframe.contentWindow.addEventListener("hashchange", later);
  } catch { /* another origin */ }
  syncSurface();
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTimeout(syncSurface, 50));

function front() {
  const visible = [...windows.values()].filter((w) => !w.minimized);
  return visible.sort((a, b) => b.z - a.z)[0];
}

function setMode(id, mode) {
  const w = windows.get(id);
  if (!w) return;
  w.el.classList.add("animating");
  // a split takes the other half from whichever window had it
  if (mode !== "float" && mode !== "fullscreen") {
    for (const other of windows.values()) if (other !== w && other.mode === mode) other.mode = "float";
  }
  w.mode = mode;
  focus(id);
  placeWindows();
  setTimeout(() => w.el.classList.remove("animating"), 260);
  save();
}

function close(id) {
  const w = windows.get(id);
  if (!w) return;
  w.el.remove();
  windows.delete(id);
  const next = front();
  if (next) focus(next.id); else sync();
}

function goHome() {
  for (const w of windows.values()) { w.minimized = true; place(w); }
  sync();
}

// the layout icons vOS uses (its icon set, `layout.*`)
const LAYOUTS = [
  { mode: "float", label: "Window", svg: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><rect x="7" y="8.5" width="10" height="7" rx="1" fill="currentColor" stroke="none"/>' },
  { mode: "fullscreen", label: "Full Screen", svg: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><rect x="5" y="7.5" width="14" height="9" rx="1" fill="currentColor" stroke="none"/>' },
  { mode: "left", label: "Split View Left", svg: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><rect x="5" y="7.5" width="6" height="9" rx="1" fill="currentColor" stroke="none"/><rect x="13" y="7.5" width="6" height="9" rx="1" opacity="0.35" fill="currentColor" stroke="none"/>' },
  { mode: "right", label: "Split View Right", svg: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><rect x="5" y="7.5" width="6" height="9" rx="1" opacity="0.35" fill="currentColor" stroke="none"/><rect x="13" y="7.5" width="6" height="9" rx="1" fill="currentColor" stroke="none"/>' },
];

/** Present the layout choices and window actions at the grabber. */
function menu(id, target) {
  const w = windows.get(id);
  const app = appOf(id);
  const isCompact = compact();
  const currentMode = isCompact ? "fullscreen" : w.mode;
  const layouts = isCompact ? "" : LAYOUTS.map((layout) =>
    `<button type="button" role="menuitemradio" class="layout" aria-checked="${currentMode === layout.mode}"
       data-action="${layout.mode}" data-testid="window-layout-${layout.mode}" aria-label="${layout.label}" title="${layout.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${layout.svg}</svg></button>`).join("");
  const action = (name, label, icon, extra = "") =>
    `<button type="button" role="menuitem" class="action ${extra}" data-action="${name}"><span>${label}</span>${symbol(icon, 17)}</button>`;
  const popover = document.createElement("ui-popover");
  popover.source = target;
  popover.preferredContentWidth = Math.min(250, document.documentElement.clientWidth - 32);
  popover.preferredContentHeight = isCompact ? 132 : 144;
  if (target.getBoundingClientRect().bottom + popover.preferredContentHeight + 20 > window.innerHeight) {
    popover.permittedArrowDirections = "down";
  }
  popover.innerHTML = `<div class="desk-menu" role="menu" aria-label="${esc(app ? app.title : id)} multitasking">
    ${isCompact ? action("home", "Home Screen", "square_grid_2x2") :
      `<div class="layouts" role="group" aria-label="Layout">${layouts}</div>`}
    ${action("reload", "Reload", "arrow_clockwise")}${action("close", "Close", "xmark", "destructive")}
  </div>`;
  const items = [...popover.querySelectorAll("[data-action]")];
  popover.addEventListener("didDismiss", () => {
    target.setAttribute("aria-expanded", "false");
    if (target.isConnected && !w.minimized) target.focus({ preventScroll: true });
    const content = $(".desk-menu", popover);
    content.inert = true;
    content.setAttribute("aria-hidden", "true");
    popover.style.pointerEvents = "none";
    setTimeout(() => popover.remove(), 300);
  }, { once: true });
  popover.addEventListener("keydown", (e) => {
    const at = items.indexOf(document.activeElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step && at >= 0) {
      e.preventDefault();
      items[(at + step + items.length) % items.length].focus();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      popover.dismiss();
    }
  });
  popover.addEventListener("click", (e) => {
    const button = e.target.closest("[data-action]");
    if (!button) return;
    popover.dismiss();
    const choice = button.dataset.action;
    if (choice === "home") returnHome(true);
    else if (choice === "close") close(id);
    else if (choice === "reload") { const frame = $("iframe", w.el); frame.src = frame.src; }
    else if (choice !== currentMode) setMode(id, choice);
  });
  $("#app").append(popover);
  target.setAttribute("aria-expanded", "true");
  popover.present();
  popover.updateComplete.then(() => {
    if (popover.isPresented) items[0].focus({ preventScroll: true });
  });
}

/** Move a window by its title bar, or resize it from its corner. Iframes don't take the pointer meanwhile. */
function drag(handle, w, kind) {
  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".window-menu") || compact()) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, wx: w.x, wy: w.y, ww: w.w, wh: w.h };
    // dragging a full-screen or split window out of place floats it again, under the pointer
    if (kind === "move" && w.mode !== "float") {
      const rect = w.el.getBoundingClientRect();
      w.mode = "float";
      w.w = Math.min(w.w || 900, rect.width);
      w.h = Math.min(w.h || 640, rect.height);
      start.wx = w.x = e.clientX - stage.getBoundingClientRect().left - w.w / 2;
      start.wy = w.y = rect.top - stage.getBoundingClientRect().top;
      start.ww = w.w; start.wh = w.h;
    }
    handle.setPointerCapture(e.pointerId);
    w.el.classList.add("dragging");
    stage.classList.add("busy");
    let zone = null;
    const preview = $(".snap-preview");
    // under the window being dragged (it comes first in the stage, so the same layer draws it below), over the rest
    preview.style.zIndex = String(w.z);
    const moveTo = (ev) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (kind === "move") {
        w.x = start.wx + dx; w.y = start.wy + dy;
        const r = stage.getBoundingClientRect();
        zone = zoneAt(ev.clientX - r.left, ev.clientY - r.top, r.width, r.height);
        const box = zone && snapBox(zone, r.width, r.height);
        preview.classList.toggle("shown", Boolean(box));
        if (box) Object.assign(preview.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
      } else { w.w = start.ww + dx; w.h = start.wh + dy; }
      place(w);
    };
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      handle.removeEventListener("pointermove", moveTo);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      w.el.classList.remove("dragging");
      stage.classList.remove("busy");
      preview.classList.remove("shown");
      if (zone && ev.type === "pointerup") {
        // it floats again where it was picked up
        w.x = start.wx; w.y = start.wy;
        setMode(w.id, zone);
      }
      save();
    };
    handle.addEventListener("pointermove", moveTo);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  });
}

// ---- the Home Screen and the home bar follow the windows -------------------------------------------------------------

function sync() {
  const top = front();
  const home = $(".home");
  home.inert = Boolean(top);
  home.classList.toggle("hidden", Boolean(top));
  $(".home-bar").classList.toggle("hidden", !top);
  syncSurface();
  save();
}
function returnHome(focusTile) {
  const appId = front()?.id;
  goHome();
  if (!focusTile) return;
  const tile = $(`.home-app[data-app="${CSS.escape(appId ?? "")}"]`);
  (tile ?? searchField).focus();
}
$(".home-bar").addEventListener("click", (e) => returnHome(e.detail === 0));
window.addEventListener("resize", placeWindows);
compactViewport.addEventListener("change", () => {
  // WebKit can dispatch resize before the media query reflects the new layout.
  placeWindows();
  syncSurface();
  $("ui-popover[presented]")?.dismiss();
});
// and if anything scrolls the desktop anyway (focus moving into an iframe), put it back
for (const el of [document.documentElement, document.body, $("#app"), stage]) {
  el.addEventListener("scroll", () => { el.scrollTop = 0; el.scrollLeft = 0; });
}

function notice(text) {
  const el = document.createElement("div");
  el.className = "notice";
  el.setAttribute("role", "status");
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

(async () => {
  await loadApps();
  // Show the search with the icons, once the Kit draws it: before the registry answers it would sit alone mid-screen,
  // and before the Kit defines it, as an empty pill (a slow Kit still shows it after 3 s).
  await Promise.race([customElements.whenDefined("ui-search-text-field"), new Promise((resolve) => setTimeout(resolve, 3000))]);
  homeScreen.classList.add("ready");
  // put back the windows of the last visit, for apps that are still registered
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "[]");
    for (const w of saved.sort((a, b) => a.z - b.z)) {
      if (!appOf(w.id)) continue;
      zTop = Math.max(zTop, w.z);
      create(w);
    }
    const top = front();
    if (top) focus(top.id); else sync();
  } catch { sync(); }
  // new registrations show up without a reload
  setInterval(loadApps, 20000);
})();
