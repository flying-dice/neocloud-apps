// The window's state: the sessions it holds, which is open, and what is asked of the person. Each session keeps its own
// xterm (its output, scrollback, size and place) and its own connection to the host, so switching never restarts,
// clears or scrolls one (story 013). Screens read `app` and call these functions; nothing else changes it.
import { Terminal } from '@xterm/xterm';
import { Connection } from './connection.ts';
import { FULL, MAX_SESSIONS, SCROLLBACK, isLive, keySequence, palette, pasted, sizeFor, withControl, type Key, type SessionState } from './session.ts';

export interface Session {
  /** The window's own number for it, for its default title ("Session 2") and its test id. */
  n: number;
  /** The title the shell set for its window (OSC 0/2), when it set one. */
  shellTitle: string | null;
  state: SessionState;
  /** The last line it printed that has something in it (story 013). */
  lastLine: string;
  /** When it last printed (story 013). */
  lastOutput: number;
  columns: number;
  rows: number;
  /** Showing its newest line (story 003). */
  atLatest: boolean;
  /** Something is selected in its output, so Copy is offered (story 010). */
  selected: boolean;
}

export const titleOf = (session: Session): string => session.shellTitle ?? `Session ${session.n}`;

interface AppState {
  sessions: Session[];
  selection: number | null;
  /** One column (a phone, a narrow window): the list, then the open session over it. */
  compact: boolean;
  /** iPad: the session has the whole window (story 020). */
  expanded: boolean;
  /** Ending this live session waits on the person's answer (story 016). */
  ending: number | null;
  /** A paste of several lines waits on the person's answer (story 017). */
  pasting: { n: number; text: string; lines: number } | null;
  /** Session Info is open for this session (story 014). */
  info: number | null;
  /** Something Terminal couldn't do, in an alert. */
  notice: { title: string; message: string } | null;
  /** Ctrl waits for the next key (story 011). */
  control: boolean;
  /** The touch keyboard is up for a session's shell: its missing keys ride on it (decisions/003). */
  typing: boolean;
}

export const app: AppState = $state({
  sessions: [], selection: null, compact: true, expanded: false, ending: null, pasting: null, info: null, notice: null,
  control: false, typing: false,
});

/** A session's xterm, where it is drawn, and its connection: kept out of the reactive state. */
interface Runtime { terminal: Terminal; element: HTMLDivElement; connection: Connection; opened: boolean; quiet: boolean; focusOnShow: boolean }
const runtimes = new Map<number, Runtime>();
let next = 1;

export const sessionByN = (n: number | null | undefined): Session | undefined => app.sessions.find(session => session.n === n);
const runtime = (n: number) => runtimes.get(n);

// ---- The output's type: the system's monospaced face at the footnote size, 13 on 18 pt, following the text size the
// browser is set to (story 012). ----
const FONT = 'ui-monospace, "SF Mono", Menlo, Menlo-Regular, monospace';
const dark = matchMedia('(prefers-color-scheme: dark)');

function textScale(): number {
  const probe = document.createElement('i');
  probe.style.cssText = 'position: absolute; visibility: hidden; font: medium sans-serif';
  document.body.append(probe);
  const scale = parseFloat(getComputedStyle(probe).fontSize) / 16;
  probe.remove();
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

const context = document.createElement('canvas').getContext('2d');
/** One character cell of the face: its advance, as xterm measures it. */
function cellWidth(size: number): number {
  if (!context) return size * 0.6021;
  context.font = `${size}px ${FONT}`;
  return context.measureText('W').width || size * 0.6021;
}

/**
 * The lineHeight that draws xterm's rows `pitch` CSS pixels apart. xterm multiplies its font's own cell height (the
 * font's bounding box, rounded up to device pixels) by lineHeight and rounds down, so a ratio of the font size would
 * draw rows taller than asked.
 */
function lineHeightFor(size: number, pitch: number): number {
  if (!context) return 1;
  context.font = `${size}px ${FONT}`;
  const metrics = context.measureText('W');
  const dpr = window.devicePixelRatio || 1;
  const cell = Math.ceil((metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent) * dpr);
  return cell ? Math.max(1, (Math.round(pitch * dpr) + 0.5) / cell) : 1;
}

dark.addEventListener('change', () => { for (const { terminal } of runtimes.values()) terminal.options.theme = palette(dark.matches); });

// ---- Sessions ----

function create(state: SessionState, lastOutput = Date.now()): Session {
  const n = next++;
  app.sessions.push({ n, shellTitle: null, state, lastLine: '', lastOutput, columns: 80, rows: 24, atLatest: true, selected: false });
  const session = sessionByN(n)!;
  const terminal = new Terminal({
    cols: 80, rows: 24, scrollback: SCROLLBACK, fontFamily: FONT, fontSize: 13, fontWeightBold: 600, cursorBlink: false,
    cursorStyle: 'block', cursorInactiveStyle: isLive(state) ? 'block' : 'none', disableStdin: !isLive(state), convertEol: false, screenReaderMode: true, theme: palette(dark.matches),
  });
  const element = document.createElement('div');
  element.className = 'xterm-host';
  const connection = new Connection({
    state: state => {
      session.state = state;
      // The steady block cursor shows only while a shell is there to type into.
      const live = isLive(state);
      terminal.options.disableStdin = !live;
      terminal.options.cursorInactiveStyle = live ? 'block' : 'none';
      if (!live) terminal.blur();
      summarize(n);
    },
    output: data => new Promise(resolve => terminal.write(data, () => {
      const run = runtime(n);
      if (run && !run.quiet) session.lastOutput = Date.now();
      if (run) run.quiet = false;
      summarize(n);
      resolve();
    })),
  });
  runtimes.set(n, { terminal, element, connection, opened: false, quiet: false, focusOnShow: false });
  terminal.onData(text => type(n, text));
  terminal.onTitleChange(title => { session.shellTitle = title.trim() || null; });
  terminal.onScroll(() => follow(n));
  terminal.onWriteParsed(() => follow(n));
  terminal.onSelectionChange(() => { session.selected = terminal.hasSelection(); });
  return session;
}

/** The list's line for a session: the last line it printed with something in it. While its shell runs, the line the
 *  cursor is on is the prompt or what is being typed, not something it printed, so it is left out. */
function summarize(n: number) {
  const session = sessionByN(n), run = runtime(n);
  if (!session || !run) return;
  const buffer = run.terminal.buffer.active;
  const cursor = buffer.baseY + buffer.cursorY;
  for (let y = isLive(session.state) ? cursor - 1 : cursor; y >= 0; y--) {
    let line = buffer.getLine(y);
    let text = line?.translateToString(true) ?? '';
    while (line?.isWrapped && y > 0) { line = buffer.getLine(--y); text = (line?.translateToString(true) ?? '') + text; }
    if (text.trim()) { session.lastLine = text.trim(); return; }
  }
  session.lastLine = '';
}

function follow(n: number) {
  const session = sessionByN(n), run = runtime(n);
  if (!session || !run) return;
  const { baseY, viewportY } = run.terminal.buffer.active;
  session.atLatest = viewportY >= baseY;
}

/** A new session, opened and ready to type into (story 013); with 8 open, it fails and says so (story 006). */
export function newSession() {
  const live = app.sessions.filter(session => isLive(session.state)).length;
  const full = live >= MAX_SESSIONS;
  const session = create(full ? { kind: 'failed', reason: FULL } : { kind: 'starting' });
  app.selection = session.n;
  if (full) return;
  // Ready to type into: focused as soon as it is drawn (xterm also draws its cursor only once it has had focus).
  runtime(session.n)!.focusOnShow = true;
  void runtime(session.n)!.connection.start();
}

/** Follows a shell the host already holds for this window, as it printed last at `lastOutput`. */
export function attachSession(id: string, lastOutput: number) {
  const session = create({ kind: 'running' }, lastOutput);
  const run = runtime(session.n)!;
  // What it printed before is its history, not news.
  run.quiet = true;
  run.connection.attach(id);
}

/** A fresh shell in the session's place, its output cleared (stories 005, 006, 008). */
export function restart(n: number) {
  const session = sessionByN(n), run = runtime(n);
  if (!session || !run) return;
  run.connection.close();
  run.terminal.reset();
  session.shellTitle = null;
  session.lastLine = '';
  void run.connection.start();
  focus(n);
}

/** Ends a session for good: it leaves the list (story 019). */
export function end(n: number) {
  const run = runtime(n);
  run?.connection.close();
  run?.terminal.dispose();
  run?.element.remove();
  runtimes.delete(n);
  app.sessions = app.sessions.filter(session => session.n !== n);
  if (app.selection === n) app.selection = null;
  if (app.info === n) app.info = null;
  if (app.pasting?.n === n) app.pasting = null;
}

/** Ending a live shell asks first (story 016); an ended one just goes. */
export function askToEnd(n: number) {
  const session = sessionByN(n);
  if (!session) return;
  if (isLive(session.state)) app.ending = n; else end(n);
}

/** Every shell this window holds ends with it (story 008). */
export function endAll() {
  for (const run of runtimes.values()) run.connection.close();
}

// ---- The open session's output ----

/** Draws the session's output in `container` and keeps its size to it; returns the way to take it out again. */
export function show(n: number, container: HTMLElement): () => void {
  const run = runtime(n);
  if (!run) return () => {};
  container.append(run.element);
  if (!run.opened) {
    run.terminal.open(run.element);
    run.opened = true;
    run.terminal.textarea?.setAttribute('aria-label', 'Terminal input');
    run.element.addEventListener('paste', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      paste(n, event.clipboardData?.getData('text/plain') ?? '');
    }, true);
  } else {
    run.terminal.refresh(0, run.terminal.rows - 1);
  }
  if (run.focusOnShow) { run.focusOnShow = false; run.terminal.focus(); }
  const resize = () => fit(n, container);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  return () => { observer.disconnect(); run.element.remove(); };
}

/** Story 004: the shell is told the columns and rows that fit, whenever the room changes. */
function fit(n: number, container: HTMLElement) {
  const session = sessionByN(n), run = runtime(n);
  if (!session || !run || !container.clientWidth || !container.clientHeight) return;
  const scale = textScale();
  const size = Math.max(10, Math.round(13 * scale)), pitch = 18 * scale;
  const style = getComputedStyle(container);
  const width = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const height = container.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  if (run.terminal.options.fontSize !== size) run.terminal.options.fontSize = size;
  const lineHeight = lineHeightFor(size, pitch);
  if (run.terminal.options.lineHeight !== lineHeight) run.terminal.options.lineHeight = lineHeight;
  const { columns, rows } = sizeFor(width, height, { width: cellWidth(size), height: pitch });
  if (columns !== run.terminal.cols || rows !== run.terminal.rows) run.terminal.resize(columns, rows);
  session.columns = columns;
  session.rows = rows;
  run.connection.resize(columns, rows);
}

export function focus(n: number) {
  const session = sessionByN(n);
  if (session && isLive(session.state)) runtime(n)?.terminal.focus();
}

export function scrollToLatest(n: number) {
  runtime(n)?.terminal.scrollToBottom();
  focus(n);
}

// ---- Typing ----

function type(n: number, text: string) {
  const session = sessionByN(n), run = runtime(n);
  if (!session || !run || !isLive(session.state)) return;
  if (app.control) {
    app.control = false;
    text = withControl(text);
  }
  run.terminal.scrollToBottom();
  if (!run.connection.send(text)) app.notice = { title: 'Typing Held', message: 'Terminal is holding as much typing as it can. Wait for the connection to come back.' };
}

/** A key the touch keyboard lacks (story 011). Ctrl applies to the next key only. */
export function pressKey(n: number, key: Key) {
  const run = runtime(n);
  if (!run) return;
  if (key === 'ctrl') app.control = !app.control;
  else {
    app.control = false;
    type(n, keySequence(key, run.terminal.modes.applicationCursorKeysMode));
  }
  focus(n);
}

/** Several lines ask first; one never does (story 017). */
export function paste(n: number, text: string) {
  const session = sessionByN(n);
  if (!session || !isLive(session.state) || !text) return;
  const { normalized, lines } = pasted(text);
  if (lines > 1) app.pasting = { n, text: normalized, lines };
  else send(n, normalized);
}

/** Types a paste the person agreed to. */
export function send(n: number, text: string) {
  const run = runtime(n);
  if (!run) return;
  run.terminal.scrollToBottom();
  run.connection.send(text.replace(/\n/g, '\r'));
  focus(n);
}

export async function pasteFromClipboard(n: number) {
  try {
    paste(n, await navigator.clipboard.readText());
  } catch {
    app.notice = { title: 'Can’t Paste Here', message: 'Allow Terminal to read the clipboard, or touch and hold in the output and choose Paste.' };
  }
}

export async function copy(n: number) {
  const run = runtime(n);
  if (!run?.terminal.hasSelection()) return;
  try {
    await navigator.clipboard.writeText(run.terminal.getSelection());
  } catch {
    app.notice = { title: 'Can’t Copy', message: 'Allow Terminal to use the clipboard, or use your device’s Copy.' };
  }
}

/** The shell's application cursor mode and its input element, for the key bar and the spec. */
export const inputOf = (n: number): HTMLTextAreaElement | undefined => runtime(n)?.terminal.textarea;
