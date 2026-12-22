import { prototypeNow } from '@neocloud/tooling/prototype-spec';

// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau), so the
// web UI shows what the prototype shows while it is checked against its spec. A screen's web query (screens.json) names
// the prototype's launch arguments: `scenario` sample (the window's three sessions, the first open), fresh (a newly
// opened Terminal) or none; `session` (the one open), `state` (the open one's), `paste` (a paste waiting), `deep` (session
// 1's shell in a deep folder, its title too long to fit).
// Typed input is echoed into the shell's output, and DELETE removes the shell. Times count back from when the prototype started, as its own do.
const HOST = 'neocloud@vos-dev';
const ESC = '\x1b';
const style = (codes, text) => `${ESC}[${codes}m${text}${ESC}[0m`;
const title = text => `${ESC}]0;${text}\x07`;
/** bash's prompt on Debian: user@host in bold green, the folder in bold blue. */
const prompt = (folder = '~', command = '') => style('1;32', HOST) + ':' + style('1;34', folder) + '$ ' + command;
const lines = list => list.join('\r\n');

/** The build session's output, under the window title its shell set (`user@host: folder`). */
const buildIn = windowTitle => title(windowTitle) + lines([
  prompt('~', 'cd notes'),
  prompt('~/notes', 'git status --short'),
  style('31', ' M') + ' src/App.svelte',
  style('31', ' M') + ' src/store.svelte.ts',
  style('31', '??') + ' src/Toolbar.svelte',
  prompt('~/notes', 'bun run build'),
  style('90', '$ vite build'),
  style('1;36', 'vite v8.4.0') + style('32', ' building for production...'),
  style('32', '✓') + ' 214 modules transformed.',
  style('90', 'dist/') + style('32', 'index.html') + style('1', '          0.62 kB'),
  style('90', 'dist/') + style('35', 'assets/index.css') + style('1', '   18.40 kB'),
  style('90', 'dist/') + style('36', 'assets/index.js') + style('1', '   142.77 kB'),
  style('32', '✓ built in 3.21s'),
  prompt('~/notes'),
]);

const build = buildIn(`${HOST}: ~/notes`);
/** -deep: the same session, its shell in a folder deep enough that only a cut in the middle keeps it (decisions/008). */
const deep = buildIn(`${HOST}: ~/projects/neocloud-apps-mono/apps/terminal`);

const LEVELS = [['INFO ', '32'], ['INFO ', '32'], ['WARN ', '33'], ['INFO ', '32'], ['ERROR', '31'], ['INFO ', '32']];
const MESSAGES = ['listener 8443 ready', 'notes: revision 41 served', 'dns: slow answer (812 ms)', 'pages: 3 sites synced',
  'keychain: token expired', 'keychain: token renewed'];
const two = number => String(number).padStart(2, '0');
const logs = title(`${HOST}: /var/log`) + lines([
  prompt('~', 'cd /var/log'),
  prompt('/var/log', 'tail -f neocloud.log'),
  // A long log, so scrolling back has somewhere to go (story 003).
  ...Array.from({ length: 60 }, (_, i) => {
    const seconds = 9 * 3600 + 20 * 60 + i * 20;
    const [level, colour] = LEVELS[i % LEVELS.length];
    return style('90', `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)} `)
      + style('1;' + colour, level) + ' ' + MESSAGES[i % MESSAGES.length];
  }),
  '',
]);

const ping = lines([
  prompt('~', 'ping -c 3 10.0.0.1'),
  'PING 10.0.0.1 56(84) bytes of data.',
  '64 bytes from 10.0.0.1: seq=1 time=0.41 ms',
  '64 bytes from 10.0.0.1: seq=2 time=0.38 ms',
  '64 bytes from 10.0.0.1: seq=3 time=0.40 ms',
  '',
  '--- 10.0.0.1 ping statistics ---',
  '3 packets transmitted, 3 received, 0% loss',
  prompt('~', 'exit'),
  'logout',
  '',
]);

/** What the person pastes on the paste screen (story 017): three lines, the last with a trailing break. */
export const PASTE = 'cd ~/notes\r\ngit pull\nbun run build\n';

/** Install the same isolated clipboard and captured window for every kind of browser test. */
export async function prepareTerminal(page, screen, { clipboard } = {}) {
  const { api, sample, paste } = terminalFixtures(screen.web?.query, prototypeNow(screen));
  await page.addInitScript(({ sample, clipboard }) => {
    if (sample) window.terminalSample = sample;
    Object.defineProperty(navigator, 'clipboard', { value: {
      readText: async () => clipboard,
      writeText: async text => { window.copied = text; },
    } });
  }, { sample, clipboard: clipboard ?? paste ?? '' });
  return api;
}

/**
 * The screen's API and the shells its window already holds (main.ts's `terminalSample`), from the screen's web query.
 * `at` is when the prototype started.
 */
export function terminalFixtures(query = '', at = Date.now()) {
  const params = new URLSearchParams(query);
  const scenario = params.get('scenario') ?? 'sample';
  const state = params.get('state');
  const open = Number(params.get('session') ?? 1);
  const shells = scenario === 'sample' ? {
    'sample-1': { output: params.has('deep') ? deep : build, lastOutput: at - 40 * 1000 },
    'sample-2': { output: logs, lastOutput: at - 3 * 60 * 1000 },
    'sample-3': { output: ping, lastOutput: at - 26 * 60 * 1000, exited: true },
  } : { 'fresh-1': { output: prompt() } };
  const sample = scenario === 'fresh' ? null : {
    sessions: scenario === 'none' ? [] : Object.entries(shells).map(([id, { lastOutput }]) => ({ id, lastOutput })),
    open: scenario === 'none' ? null : open,
  };
  const reads = {}, sent = {};
  let opened = 0;
  const api = (method, path, body) => {
    if (method === 'GET' && path === 'session') return { available: true };
    if (method === 'POST' && path === 'session') {
      if (state === 'starting') return new Promise(() => {});
      // A start that fails fails once: Try Again then starts the shell (story 006).
      opened += 1;
      const first = opened === 1;
      if (state === 'failed' && first) return { status: 503, body: { error: 'The shell couldn’t be started.' } };
      if (state === 'refused' && first) return { status: 403, body: { error: 'Open Terminal directly to use a session.', code: 'wrong-origin' } };
      const id = 'fresh-' + opened;
      shells[id] ??= { output: prompt() };
      return { id };
    }
    const [, id, op] = path.match(/^session\/([\w-]+)(?:\/(\w+))?/) ?? [];
    const shell = shells[id];
    if (!shell) return { status: 404, body: { error: 'No such session.', code: 'no-such-session' } };
    if (method === 'GET' && op === 'output') {
      const read = reads[id] = (reads[id] ?? 0) + 1;
      // The open session's state: its output arrives, then the host stops answering or no longer has it.
      if (read > 1 && id.endsWith('-' + open) && state === 'away') return { status: 500, body: { error: 'The node didn’t answer.' } };
      if (read > 1 && id.endsWith('-' + open) && state === 'timedout') return { status: 404, body: { error: 'No such session.' } };
      // What the shell printed since the last read: all of it at first, then what typing echoed.
      const output = Buffer.from(shell.output, 'utf8');
      const data = output.subarray(sent[id] ?? 0).toString('base64');
      const next = sent[id] = output.length;
      return { data, next, truncated: false, state: shell.exited ? 'exited' : 'running', exit: shell.exited ? 0 : null };
    }
    // The shell echoes what is typed, and gives a new prompt for each line, as bash does.
    if (method === 'POST' && op === 'input') {
      const typed = Buffer.from(body?.data ?? '', 'base64').toString('utf8');
      shell.output += typed.replace(/\r\n|\r|\n/g, '\r\n' + prompt());
      return { accepted: Buffer.byteLength(typed) };
    }
    if (method === 'POST' && op === 'resize') return { ok: true };
    if (method === 'DELETE') { delete shells[id]; return { closed: true }; }
    return undefined;
  };
  return { api, sample, paste: params.has('paste') ? PASTE : null };
}
