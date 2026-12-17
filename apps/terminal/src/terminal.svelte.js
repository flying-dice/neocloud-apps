// The Terminal window's state, its xterm canvas and the requests behind them. One window, one session (decision 002).
import { flushSync } from 'svelte';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { f7 } from 'framework7-svelte/shared/f7.js';
import { TerminalConnection } from './connection.js';
import { consoleColors, keySequence, pasted, sessionScope, sizeWords, statusWord, withControl } from './session.js';

// The touch keys come and go at 700 (decision 007), and the card's larger iPad type starts there.
const wide = matchMedia('(width >= 700px)');
// Framework7 animates its sheet and alerts unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** What the window shows. */
export const ui = $state({
  state: 'starting',
  message: 'Starting the shell…',
  scope: null,
  size: '80 columns, 24 rows',
  ctrl: false,
  latest: false,
  selection: false,
  announcement: '',
  /** The Session sheet is asked for; `sheet` is the Popup that shows it ({ key, open }; Sheet.svelte). */
  info: false,
  sheet: null,
  /** The More menu's Popover ({ key, target, closing, next }; Menu.svelte). */
  menu: null,
  /** A confirmation is open (Framework7 Dialog): the window behind it is inert. */
  confirming: false,
});

/** Elements the window registers when it mounts (the screen and canvas), and the Framework7 controls it
 *  focuses, found by ID because the state bar's actions come and go with the state. */
export const elements = {
  get sessionInfo() { return document.getElementById('terminal-session-info'); },
  get retry() { return document.getElementById('terminal-retry'); },
  get restart() { return document.getElementById('terminal-restart'); },
};

let terminal;
let fit;
let font;
let toast;
let transientKey = 0;
/** The open confirmation: { instance, action, closed } */
let confirmation = null;
let infoTrigger = null;

const connection = new TerminalConnection({
  state: renderState,
  output: data => new Promise(resolve => {
    if (data.length) terminal.write(data, resolve);
    else resolve();
  }),
  notice,
  reset() {
    terminal.reset();
    terminal.clear();
    setCtrl(false);
    updateLatest();
  },
});

export function usable() {
  return ['running', 'away'].includes(ui.state);
}

/** Something is in front of the terminal: the Session sheet, a confirmation or the More menu. */
function covered() {
  return ui.info || !!ui.sheet || !!confirmation || !!ui.menu;
}

export function focusTerminal() {
  if (usable() && !covered()) terminal.focus();
}

function renderState(state, message = '') {
  ui.state = state;
  ui.message = message;
  ui.scope = state === 'starting' || state === 'failed' ? null : sessionScope(connection.scope);
  const active = usable();
  terminal.options.disableStdin = !active;
  terminal.textarea.tabIndex = active ? 0 : -1;
  flushSync();
  if (!active) {
    setCtrl(false);
    terminal.blur();
    if (state === 'ended' && !covered()) elements.restart?.focus();
  } else if (state === 'running' && (!document.activeElement || document.activeElement === document.body)) {
    focusTerminal();
  }
}

/**
 * A short notice in Framework7's Toast over the window's foot, for 6.5 seconds. The toast is drawn only; the window's
 * live region says the same words, so a screen reader hears them once.
 */
function notice(message) {
  toast?.close();
  ui.announcement = '';
  flushSync();
  ui.announcement = message;
  const current = f7.toast.create({
    text: message, position: 'bottom', closeTimeout: 6500, cssClass: 'tm-notice', destroyOnClose: true,
    on: { closed: () => { if (toast === current) toast = null; } },
  });
  toast = current;
  current.el.dataset.testid = 'terminal-notice';
  current.el.setAttribute('aria-hidden', 'true');
  current.open();
}

/**
 * The lineHeight option that draws xterm's rows `pitch` CSS pixels apart. xterm multiplies its font's own cell height
 * (the canvas font bounding box, as its character measure takes it, rounded up to device pixels) by lineHeight and
 * rounds down, so a CSS line height read as a ratio of the font size draws rows taller than the CSS says.
 */
function rowLineHeight(fontSize, family, pitch) {
  const dpr = window.devicePixelRatio || 1;
  const context = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(1, 1).getContext('2d')
    : document.createElement('canvas').getContext('2d');
  context.font = fontSize + 'px ' + family;
  const metrics = context.measureText('W');
  let cell = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
  if (!(cell > 0)) {
    // xterm's own fallback: the height of a line of the font set in the page.
    const probe = document.createElement('span');
    probe.style.cssText = 'position: absolute; visibility: hidden; white-space: pre; line-height: normal';
    probe.style.fontFamily = family;
    probe.style.fontSize = fontSize + 'px';
    probe.textContent = 'W';
    elements.canvas.append(probe);
    cell = probe.offsetHeight;
    probe.remove();
  }
  const deviceCell = Math.ceil(cell * dpr);
  if (!deviceCell) return 1;
  // Half a device pixel over the target keeps xterm's rounding down on the target.
  return Math.max(1, (Math.round(pitch * dpr) + 0.5) / deviceCell);
}

/**
 * Fits the grid to the canvas and tells the session. A window the launcher hides (display: none around its iframe, as
 * on the Home Screen) has no layout: its styles read empty and its canvas has no size, so nothing is measured until it
 * shows again, when the ResizeObserver refits it.
 */
function measure() {
  if (!elements.canvas.clientWidth || !elements.canvas.clientHeight) return false;
  // Follow the browser's text size setting: its medium size against the usual 16 px.
  const probe = document.createElement('i');
  probe.style.cssText = 'position: absolute; visibility: hidden; font: medium sans-serif';
  document.body.append(probe);
  const scale = parseFloat(getComputedStyle(probe).fontSize) / 16;
  probe.remove();
  // The console island's type changes at 700 (the card's iPad output is larger than the phone's).
  const { size, pitch } = consoleType(elements.screen);
  if (![scale, size, pitch].every(Number.isFinite)) return false;
  terminal.options.fontSize = Math.max(10, Math.round(size * scale));
  terminal.options.lineHeight = rowLineHeight(terminal.options.fontSize, font.family, pitch * scale);
  const dims = fit.proposeDimensions();
  if (!dims || !Number.isFinite(dims.cols) || !Number.isFinite(dims.rows)) return false;
  const cols = Math.min(500, Math.max(2, dims.cols));
  const rows = Math.min(200, Math.max(2, dims.rows));
  if (cols !== terminal.cols || rows !== terminal.rows) terminal.resize(cols, rows);
  if (cols !== connection.size?.cols || rows !== connection.size?.rows) connection.resize(cols, rows);
  ui.size = sizeWords(terminal.cols, terminal.rows);
  return true;
}

export const infoState = () => statusWord(ui.state, ui.message);

// ---- Transient controls. The Session sheet is a Framework7 Popup (Sheet.svelte), More a Popover (Menu.svelte) and the
// two confirmations a Dialog. Each popup and menu carries a key, so one dismissed or replaced while it opens or closes
// clears only its own state, and the window forgets it only once Framework7 reports it closed. ----

/** Focus goes back to the terminal once nothing is in front of it, or else to the control that opened the sheet. */
function settleFocus(trigger) {
  if (covered()) return;
  const active = document.activeElement;
  if (active && active !== document.body && !active.closest('.popup, .popover, .dialog')) return;
  if (usable()) terminal.focus();
  else if (trigger?.isConnected && trigger.checkVisibility?.() !== false) trigger.focus({ preventScroll: true });
  else (ui.state === 'ended' ? elements.restart : ui.state === 'failed' ? elements.retry : elements.sessionInfo)?.focus();
}

export function openInfo(trigger = document.activeElement) {
  hideActions();
  dismissConfirmation();
  ui.size = sizeWords(terminal.cols, terminal.rows);
  infoTrigger = trigger;
  ui.info = true;
  ui.sheet ??= { key: ++transientKey, open: false };
}

export function closeInfo() {
  ui.info = false;
}

/** The popup has closed: it is unmounted, or mounted afresh if the sheet was asked for again while it closed. */
export function forgetSheet(key) {
  if (ui.sheet?.key !== key) return;
  ui.sheet = ui.info ? { key: ++transientKey, open: false } : null;
  if (!ui.sheet) settleFocus(infoTrigger);
}

/** The prototype's alert: Cancel first and focused, then the action, red when something would be lost. */
function ask(title, description, label, action, destructive = false) {
  hideActions();
  closeInfo();
  dismissConfirmation();
  const opener = document.activeElement;
  const current = { action, closed: false };
  current.instance = f7.dialog.create({
    title, text: description, cssClass: 'tm-alert', destroyOnClose: true, animate: !reducedMotion.matches,
    buttons: [
      { text: 'Cancel', strong: destructive, onClick: () => answer(current, false) },
      { text: label, strong: !destructive, color: destructive ? 'red' : undefined, onClick: () => answer(current, true) },
    ],
    on: {
      close() {
        current.closed = true;
        // A replaced alert keeps its place in the DOM while it fades: only the current one carries the test IDs.
        for (const node of [dialog, cancelButton, confirmButton]) delete node.dataset.testid;
        if (confirmation !== current) return;
        confirmation = null;
        ui.confirming = false;
        flushSync();
        settleFocus(opener);
      },
    },
  });
  const dialog = current.instance.el;
  dialog.dataset.testid = 'terminal-confirmation';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.querySelector('.dialog-title').id = 'confirm-title';
  dialog.querySelector('.dialog-text').id = 'confirm-description';
  dialog.setAttribute('aria-labelledby', 'confirm-title');
  dialog.setAttribute('aria-describedby', 'confirm-description');
  const [cancelButton, confirmButton] = dialog.querySelectorAll('.dialog-button');
  cancelButton.dataset.testid = 'terminal-cancel';
  confirmButton.dataset.testid = 'terminal-confirm';
  for (const button of [cancelButton, confirmButton]) Object.assign(button, { type: 'button', tabIndex: 0 });
  confirmation = current;
  ui.confirming = true;
  current.instance.open();
  cancelButton.focus();
}

function answer(current, confirmed) {
  if (current.closed || confirmation !== current) return;
  const { action } = current;
  current.action = null;
  // Framework7 closes the dialog after its button's handler. Run the action after that, with the window live again.
  queueMicrotask(() => { if (confirmed) action?.(); });
}

/** The front-most alert goes at once, without its transition, and asks nothing. */
function dismissConfirmation() {
  const current = confirmation;
  if (!current) return;
  current.action = null;
  if (!current.closed) current.instance.close(false);
}

/** Escape closes the front-most control: the confirmation (keeping the shell), then the Session sheet. */
function closeFrontmost(event) {
  if (event.key !== 'Escape' || event.defaultPrevented) return false;
  if (confirmation) dismissConfirmation();
  else if (ui.info) closeInfo();
  else return false;
  event.preventDefault();
  event.stopPropagation();
  return true;
}

export function openActions(target) {
  dismissConfirmation();
  const menu = { key: ++transientKey, target, closing: false, next: null };
  // A menu asked for while another is open waits for that one to close: Framework7 keeps a popover's outside-click
  // handler until it reports it closed.
  if (!ui.menu) ui.menu = menu;
  else Object.assign(ui.menu, { closing: true, next: menu });
}

export function forgetMenu(key) {
  if (ui.menu?.key !== key) return;
  ui.menu = ui.menu.next;
  if (!ui.menu) settleFocus();
}

function hideActions() {
  if (ui.menu) Object.assign(ui.menu, { closing: true, next: null });
}

export function newSession() {
  hideActions();
  if (usable()) {
    ask('Start a new session?', 'The shell and what it is doing will end.', 'New Session', () => connection.replace(), true);
  } else if (ui.state !== 'starting') {
    void connection.replace();
  }
}

export function retry() {
  void connection.start();
}

/** More: Copy, Paste and New Session, as the prototype's pull-down orders them (design 004). */
export function menuEntries() {
  return [
    { label: 'Copy', icon: 'doc_on_doc', test: 'terminal-copy', enabled: ui.selection, run: () => void copy() },
    { label: 'Paste', icon: 'doc_on_clipboard', test: 'terminal-paste', enabled: usable(), run: () => void pasteFromClipboard() },
    { label: usable() ? 'New Session…' : 'New Session', icon: 'plus', test: 'terminal-menu-new-session',
      enabled: ui.state !== 'starting', run: newSession },
  ];
}

function updateLatest() {
  const { baseY, viewportY } = terminal.buffer.active;
  ui.latest = viewportY < baseY;
}

export function jumpToLatest() {
  terminal.scrollToBottom();
  focusTerminal();
}

function setCtrl(held) {
  ui.ctrl = held;
}

function input(text) {
  if (!usable()) return;
  terminal.scrollToBottom();
  if (ui.ctrl) {
    setCtrl(false);
    text = withControl(text);
  }
  connection.send(text);
}

export function pressKey(key) {
  if (key === 'ctrl') setCtrl(!ui.ctrl);
  else input(keySequence(key, terminal.modes.applicationCursorKeysMode));
  focusTerminal();
}

function paste(text) {
  if (!usable() || !text) return;
  const { normalized, lines } = pasted(text);
  const send = () => {
    if (!usable()) return;
    terminal.scrollToBottom();
    connection.send(normalized.replace(/\n/g, '\r'));
    focusTerminal();
  };
  if (lines > 1) ask('Paste ' + lines + ' lines?', 'The shell runs each line as soon as it arrives.', 'Paste', send);
  else send();
}

async function pasteFromClipboard() {
  try {
    paste(await navigator.clipboard.readText());
  } catch {
    notice('Clipboard access was unavailable. Focus the terminal and use your device’s Paste action.');
    focusTerminal();
  }
}

async function copy() {
  if (!terminal.hasSelection()) return;
  try {
    await navigator.clipboard.writeText(terminal.getSelection());
    notice('Copied');
  } catch {
    notice('Clipboard access was unavailable.');
  }
  focusTerminal();
}

function shortcuts(event) {
  if (closeFrontmost(event)) return;
  // Framework7 draws the bar items as links: Space presses them as it does a button.
  if (event.key === ' ' && event.target.matches?.('a[role="button"]')) {
    event.preventDefault();
    event.target.click();
    return;
  }
  // A sheet sliding away is no longer in front: Command-I asks for it again.
  if (ui.info || confirmation || ui.menu) return;
  const key = event.key.toLowerCase();
  const take = () => { event.preventDefault(); event.stopPropagation(); };
  if (key === 'f6') {
    take();
    if (elements.canvas.contains(event.target)) elements.sessionInfo.focus();
    else focusTerminal();
  } else if (event.metaKey && key === 'i') {
    take();
    openInfo(elements.sessionInfo);
  } else if (event.metaKey && key === 'n') {
    take();
    newSession();
  } else if ((event.metaKey || event.ctrlKey) && key === 'c' && terminal.hasSelection() && elements.canvas.contains(event.target)) {
    take();
    void copy();
  }
}

/** The canvas's monospaced type and row pitch, as the console (.tm-screen) declares them. */
function consoleType(screen) {
  const style = getComputedStyle(screen);
  return { family: style.fontFamily, size: parseFloat(style.fontSize), pitch: parseFloat(style.lineHeight) };
}

/**
 * An on-screen keyboard shortens the visual viewport: the window ends where it does (--tm-keyboard-inset), so the
 * prompt and the touch keys stay above the keyboard and the grid refits. A pinch zoom changes nothing.
 */
function followKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const update = () => {
    const zoomed = Math.abs(viewport.scale - 1) >= 0.01;
    const keyboard = zoomed ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    document.documentElement.style.setProperty('--tm-keyboard-inset', keyboard + 'px');
  };
  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
  update();
}

/**
 * Crossing 700 shows or hides the touch keys (decision 007). A focused control the change hid falls back to the
 * terminal, or to Session when no shell runs; focus that is still visible stays.
 */
function followBreakpoint() {
  let last = null;
  document.addEventListener('focusin', event => { last = event.target; }, true);
  wide.addEventListener('change', () => requestAnimationFrame(() => {
    const active = document.activeElement;
    const lost = !active || active === document.body || active.checkVisibility?.() === false;
    if (!lost || !last || last.checkVisibility?.() !== false || covered()) return;
    // Session moves between navbar slots. Restore its replacement when the old link unmounts.
    const target = last.id === 'terminal-session-info' || !usable() ? elements.sessionInfo : terminal.textarea;
    target.focus({ preventScroll: true });
  }));
}

/** Opens the canvas and the session once the window has mounted. */
export async function start() {
  // The built page adds its stylesheet beside this module; read the console's type once that sheet applies.
  const sheet = document.querySelector('link[rel="stylesheet"]');
  if (sheet && !sheet.sheet) {
    await new Promise(resolve => {
      sheet.addEventListener('load', resolve, { once: true });
      sheet.addEventListener('error', resolve, { once: true });
    });
  }
  font = consoleType(elements.screen);
  // Measure cells in the console's monospaced face, not a fallback that is swapped out after the first fit.
  await Promise.race([document.fonts.load(font.size + 'px ' + font.family), new Promise(resolve => setTimeout(resolve, 1500))])
    .catch(() => {});
  terminal = new Terminal({
    cols: 80, rows: 24, scrollback: 5000, fontFamily: font.family, fontSize: font.size,
    lineHeight: rowLineHeight(font.size, font.family, font.pitch),
    fontWeightBold: 600, cursorBlink: false, cursorInactiveStyle: 'none', convertEol: false, disableStdin: true,
    screenReaderMode: true, theme: consoleColors,
  });
  fit = new FitAddon();
  terminal.loadAddon(fit);
  terminal.open(elements.canvas);
  terminal.textarea.dataset.testid = 'terminal-input';
  terminal.textarea.setAttribute('aria-label', 'Terminal input');
  terminal.textarea.tabIndex = -1;

  // The canvas can settle before xterm has measured its character cells.
  const initialFit = terminal.onRender(() => {
    if (measure()) initialFit.dispose();
  });
  new ResizeObserver(measure).observe(elements.canvas);
  window.addEventListener('resize', measure);
  followKeyboard();
  window.visualViewport?.addEventListener('resize', measure);

  terminal.onData(input);
  terminal.onScroll(updateLatest);
  terminal.onWriteParsed(updateLatest);
  terminal.onSelectionChange(() => { ui.selection = terminal.hasSelection(); });
  elements.canvas.addEventListener('paste', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    paste(event.clipboardData?.getData('text/plain'));
  }, true);
  document.addEventListener('keydown', shortcuts, true);

  followBreakpoint();

  window.addEventListener('focus', () => {
    if (document.activeElement === document.body) focusTerminal();
  });
  window.addEventListener('pagehide', () => connection.close());
  window.addEventListener('pageshow', event => {
    if (event.persisted) void connection.replace();
  });
  void connection.start();
}
