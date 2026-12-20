// Terminal's rules, with no DOM: where a session is and what it says (stories 005–008, 014), the size the shell is told
// (story 004), what a key sends (story 011), how a paste is counted (story 017) and the output's colours (decisions/002).
// The prototype's Model.swift holds the same rules.

/** Where a session is. */
export type SessionState =
  | { kind: 'starting' }
  | { kind: 'running' }
  /** The host isn't answering; typing is held (story 007). */
  | { kind: 'away' }
  | { kind: 'exited'; code: number }
  | { kind: 'signalled'; signal: string }
  /** Ended by the host after 3 minutes without word (story 008). */
  | { kind: 'timedOut' }
  /** Ended to make room for a newer session (stories 008 and 013). */
  | { kind: 'replaced' }
  /** The shell couldn't be started; the host's sentence when it gave one (story 006). */
  | { kind: 'failed'; reason: string | null };

export const SHELL = '/bin/bash';
export const FOLDER = '/var/lib/neocloud';
export const TERMINAL_TYPE = 'xterm-256color';
export const SCROLLBACK = 5000;
export const MAX_SESSIONS = 8;
export const FULL = '8 sessions are open already. End one first.';

/** A shell is there (or coming): typing reaches it, and ending it asks first (story 016). */
export const isLive = (state: SessionState): boolean => ['starting', 'running', 'away'].includes(state.kind);

/** The status, in the same words wherever it appears (story 014). */
export function word(state: SessionState): string {
  switch (state.kind) {
    case 'starting': return 'Starting';
    case 'running': return 'Running';
    case 'away': return 'Connection away';
    case 'exited': case 'signalled': return 'Shell exited';
    case 'timedOut': case 'replaced': return 'Session ended';
    case 'failed': return 'Could not start';
  }
}

/** What the person reads about the session, or null while it simply runs. */
export function sentence(state: SessionState): string | null {
  switch (state.kind) {
    case 'running': return null;
    case 'starting': return 'Starting the shell…';
    case 'away': return 'The host isn’t answering. What you type is sent when the connection is back.';
    case 'exited': return state.code === 0 ? 'The shell exited.' : `The shell exited with code ${state.code}.`;
    case 'signalled': return `The shell was ended (${state.signal}).`;
    case 'timedOut': return 'This session has ended: Terminal was away for too long.';
    case 'replaced': return 'This session was ended to make room for a new one.';
    case 'failed': return state.reason ?? 'The shell couldn’t be started.';
  }
}

/** The one next step, when there is one: a fresh shell in the session's place (stories 005, 006, 008). */
export function nextStep(state: SessionState): string | null {
  switch (state.kind) {
    case 'exited': case 'signalled': case 'timedOut': case 'replaced': return 'Restart';
    case 'failed': return 'Try Again';
    default: return null;
  }
}

/** How a shell's exit code reads: a negative code is the signal that ended it. */
export function exitState(code: number | null | undefined): SessionState {
  if (!code || code > 0) return { kind: 'exited', code: code ?? 0 };
  const signal = ({ 1: 'SIGHUP', 2: 'SIGINT', 3: 'SIGQUIT', 9: 'SIGKILL', 11: 'SIGSEGV', 15: 'SIGTERM' } as Record<number, string>)[-code];
  return { kind: 'signalled', signal: signal ?? 'signal ' + -code };
}

/** The size the shell is told, from the room there is and one character cell (story 004): 2–500 by 2–200. */
export function sizeFor(width: number, height: number, cell: { width: number; height: number }): { columns: number; rows: number } {
  const columns = Math.floor(width / cell.width), rows = Math.floor(height / cell.height);
  return { columns: Math.min(Math.max(columns || 2, 2), 500), rows: Math.min(Math.max(rows || 2, 2), 200) };
}

export const sizeText = (columns: number, rows: number): string =>
  `${columns} ${columns === 1 ? 'column' : 'columns'}, ${rows} ${rows === 1 ? 'row' : 'rows'}`;

/** Pasted text with CRLF and CR as one break, and how many lines it runs (a trailing break adds none). */
export function pasted(text: string): { normalized: string; lines: number } {
  const normalized = text.replace(/\r\n?/g, '\n');
  return { normalized, lines: normalized ? normalized.replace(/\n$/, '').split('\n').length : 0 };
}

/** The keys a touch keyboard lacks (decisions/003), in the bar's order. */
export const KEYS = [
  { key: 'esc', title: 'esc', name: 'Escape' },
  { key: 'tab', title: 'tab', name: 'Tab' },
  { key: 'ctrl', title: 'ctrl', name: 'Control' },
  { key: 'up', symbol: 'arrow.up', name: 'Up Arrow' },
  { key: 'down', symbol: 'arrow.down', name: 'Down Arrow' },
  { key: 'left', symbol: 'arrow.left', name: 'Left Arrow' },
  { key: 'right', symbol: 'arrow.right', name: 'Right Arrow' },
] as const;
export type Key = (typeof KEYS)[number]['key'];

/** What a key sends. Arrows follow the application cursor mode the program asked for. */
export function keySequence(key: Exclude<Key, 'ctrl'>, applicationCursor: boolean): string {
  const prefix = applicationCursor ? '\x1bO' : '\x1b[';
  return { esc: '\x1b', tab: '\t', up: prefix + 'A', down: prefix + 'B', right: prefix + 'C', left: prefix + 'D' }[key];
}

/** A held Ctrl turns the next letter (or @ [ \ ] ^ _ ?) into its control character. */
export function withControl(text: string): string {
  if (!/^[a-z@[\\\]^_?]$/i.test(text)) return text;
  return String.fromCharCode(text === '?' ? 127 : text.toUpperCase().charCodeAt(0) & 31);
}

/**
 * The 16 standard colours per appearance (decisions/002), each at least 3:1 against the page's ground (white in light,
 * black in dark), measured in designs/001-terminal.md: black, red, green, yellow, blue, magenta, cyan, white, then the
 * bright eight. The text is the label colour; the cursor a steady block in it.
 */
const SHADES: [string, string][] = [
  ['#000000', '#8E8E93'], ['#C41A16', '#FF6961'], ['#1D7F2F', '#4CD964'], ['#8A6A00', '#FFD60A'],
  ['#0A50D0', '#6BA4FF'], ['#A02FB0', '#DA8FFF'], ['#0B7285', '#5AC8FA'], ['#6E6E73', '#E5E5EA'],
  ['#6E6E73', '#98989D'], ['#D70015', '#FF7B73'], ['#248A3D', '#30D158'], ['#946C00', '#FFE15A'],
  ['#0040DD', '#8AB8FF'], ['#8944AB', '#E5A9FF'], ['#0E7C86', '#70D7FF'], ['#3A3A3C', '#FFFFFF'],
];
const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

export function palette(dark: boolean): Record<string, string> {
  const shade = (index: number) => SHADES[index][dark ? 1 : 0];
  const ground = dark ? '#000000' : '#FFFFFF', label = dark ? '#FFFFFF' : '#000000';
  return {
    background: ground, foreground: label, cursor: label, cursorAccent: ground,
    // The system's text selection: the tint, light enough to read the text through.
    selectionBackground: dark ? '#0A84FF66' : '#007AFF40',
    ...Object.fromEntries(NAMES.map((name, index) => [name, shade(index)])),
    ...Object.fromEntries(NAMES.map((name, index) => ['bright' + name[0].toUpperCase() + name.slice(1), shade(index + 8)])),
  };
}

/** A session's time in the list: the hour and minute it last printed, as the device writes times. */
export const timeText = (at: number): string => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
