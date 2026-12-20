// Pure rules of the Terminal window: what the Session sheet says, what a key sends and how pasted text is counted.

/** The touch keys a screen keyboard lacks (decision 007): test id suffix, label or Framework7 Icons glyph, and accessible name. */
export const touchKeys = [
  { key: 'esc', label: 'Esc' },
  { key: 'tab', label: 'Tab' },
  { key: 'ctrl', label: 'Ctrl' },
  { key: 'up', icon: 'arrow_up', name: 'Up' },
  { key: 'down', icon: 'arrow_down', name: 'Down' },
  { key: 'left', icon: 'arrow_left', name: 'Left' },
  { key: 'right', icon: 'arrow_right', name: 'Right' },
];

/** What a touch key sends. Arrows follow the application cursor mode the program asked for. */
export function keySequence(key, applicationCursor) {
  const prefix = applicationCursor ? '\x1bO' : '\x1b[';
  return { esc: '\x1b', tab: '\t', up: prefix + 'A', down: prefix + 'B', right: prefix + 'C', left: prefix + 'D' }[key];
}

/** A held Ctrl turns the next letter (or @ [ \ ] ^ _ ?) into its control character. */
export function withControl(text) {
  if (!/^[a-z@[\\\]^_?]$/i.test(text)) return text;
  return String.fromCharCode(text === '?' ? 127 : text.toUpperCase().charCodeAt(0) & 31);
}

/** Pasted text with CRLF and CR as one break, and how many lines it runs (a trailing break adds none). */
export function pasted(text) {
  const normalized = text.replace(/\r\n?/g, '\n');
  return { normalized, lines: normalized.replace(/\n$/, '').split('\n').length };
}

/**
 * The shell and folder a provider with an authorized PTY scope reports for the session (NEOC-614), or null. The
 * qualified provider runs the operator's fixed program and reports neither, so the sheet says the operator sets them.
 */
export function sessionScope(scope) {
  const text = value => typeof value === 'string' && value.trim() && value.length <= 4096 ? value : null;
  const shell = text(scope?.shell);
  const directory = text(scope?.directory);
  return shell && directory ? { shell, directory } : null;
}

/** The Session sheet's status word for a window state; an ended session repeats the bar's sentence. */
export function statusWord(state, message) {
  return { failed: 'Could not start', starting: 'Starting', running: 'Running', away: 'Connection away', ended: message }[state];
}

/** The size as the sheet reads it: “123 columns, 32 rows”. */
export const sizeWords = (cols, rows) => cols + ' columns, ' + rows + ' rows';

/**
 * The terminal's sixteen colours on the card's dark canvas (decision 004), as the approved card draws its session: gray
 * for black, the card's red, mint green, orange, blue and violet, a cyan between green and blue, and a light gray for
 * white; each bright colour a step lighter (30% toward white). The cursor is the prompt's green and a selection the blue at 35 % on the canvas.
 */
// The console island's background and colour in src/style.css (.tm-screen): change them together.
const canvas = '#000000';
const foreground = '#f5f5fb';
const tones = ['#7c8090', '#ffa4ae', '#86dfbc', '#ffbd7a', '#409cff', '#b8aefc', '#63bede', '#babecd'];
// `amount` of `tone` over `base`, channel by channel.
const mix = (tone, base, amount) => '#' + [1, 3, 5].map(at => {
  const channel = hex => parseInt(hex.slice(at, at + 2), 16);
  return Math.round(channel(tone) * amount + channel(base) * (1 - amount)).toString(16).padStart(2, '0');
}).join('');
const brighter = tone => mix(tone, '#ffffff', 0.7);
const ansiNames = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
export const consoleColors = {
  background: canvas,
  foreground,
  cursor: tones[2],
  cursorAccent: canvas,
  selectionBackground: mix(tones[4], canvas, 0.35),
  ...Object.fromEntries(ansiNames.map((name, index) => [name, tones[index]])),
  // Bright black is the white tone and bright white the foreground; the others a step lighter.
  ...Object.fromEntries(ansiNames.map((name, index) => ['bright' + name[0].toUpperCase() + name.slice(1),
    index === 0 ? tones[7] : index === 7 ? foreground : brighter(tones[index])])),
};
