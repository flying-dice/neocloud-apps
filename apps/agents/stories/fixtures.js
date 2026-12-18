// The Agents data a whole-app story runs on: the prototype's sample agents and chats (AgentsGlassEngine.swift), served
// by a stand-in for the window's two reads, `GET api/agents` and `GET api/chats/:id`. Nothing here touches a backend.
const minutes = count => new Date(Date.now() - count * 60000).toISOString();

const providers = { remote: { supported: true }, container: { supported: true }, program: { supported: true } };
const agents = [
  { id: 1, kind: 'container', name: 'Claude Code', folder: '/workspace', command: 'claude-code-acp', image: 'ghcr.io/example/coder:1.4' },
  { id: 2, kind: 'remote', name: 'Build Bot', endpoint: 'ws://build.example.com:5424/acp', folder: '/' },
  { id: 3, kind: 'program', name: 'Local Helper', folder: '/Users/sam/Projects', command: '/usr/local/bin/helper-acp' },
];
const chats = () => [
  { id: 11, agent: 1, title: 'Fix the failing login test', updated: minutes(4) },
  { id: 12, agent: 2, title: 'Why is the nightly build red?', updated: minutes(15) },
  { id: 13, agent: 3, title: 'Summarise this week’s pull requests', updated: minutes(60) },
  { id: 14, agent: 1, title: 'Rename the settings module', updated: minutes(300) },
];

// Chat 11 is the prototype's full turn, in order: the request, the agent's reasoning, its plan, three tool calls, its
// answer, a file change and a permission request. A scenario shows a prefix of it (the prototype's `upto:<n>`).
const items11 = [
  { id: 1, kind: 'user', text: 'The login test fails on CI but passes locally. Can you find out why?' },
  { id: 2, kind: 'thought', text: 'The test depends on the clock. CI runs in UTC, so a token that expires at midnight local time may already be expired.' },
  { id: 3, kind: 'plan', title: 'Plan', steps: [
    { text: 'Read the test and the helper it uses', state: 'done' }, { text: 'Reproduce with TZ=UTC', state: 'done' },
    { text: 'Fix the expiry maths', state: 'active' }, { text: 'Run the suite', state: 'todo' }] },
  { id: 4, kind: 'tool', title: 'Read tests/login.test.ts' }, { id: 5, kind: 'tool', title: 'Read src/session.ts' },
  { id: 6, kind: 'tool', title: 'Ran TZ=UTC npm test' },
  { id: 7, kind: 'agent', text: 'The token’s expiry is computed with local midnight. Under UTC it is already in the past, so the test fails. Fix: compute expiry from Date.now() and keep the one-hour window. I am applying that now.' },
  { id: 8, kind: 'file', path: 'src/session.ts', added: 6, removed: 3 },
  { id: 9, kind: 'permission', title: 'Run npm test?', detail: 'npm test', options: [
    { id: 'once', label: 'Allow Once', kind: 'allow_once' }, { id: 'always', label: 'Always Allow', kind: 'allow_always' },
    { id: 'no', label: 'Refuse', kind: 'reject_once' }] },
];
const transcripts = {
  12: { id: 12, agent: 2, title: 'Why is the nightly build red?', working: false, items: [
    { id: 1, kind: 'user', text: 'Why is the nightly build red?' },
    { id: 2, kind: 'agent', text: 'The lint step fails on one unused import in build/cache.ts.' },
  ] },
};
/** Chat 11 cut after `upto` items, working or not. */
const chat11 = ({ upto = items11.length, working = false } = {}) =>
  ({ id: 11, agent: 1, title: 'Fix the failing login test', working, items: items11.slice(0, upto) });

/** What each whole-app story shows: its registry, and the chat it opens (the prototype's `--keys`). */
const full = () => ({ agents, providers, chats: chats() });
/** What each whole-app story shows: its registry and the one thing done once the window has loaded (FullApp.svelte), as
 *  the prototype's `--keys` do. `chat` shows a prefix of chat 11 (`upto`), `working` its Working… state. */
export const scenarios = {
  list: { registry: full },                                                           // col:sidebar
  empty: { registry: () => ({ agents: [], providers, chats: [] }) },                  // empty
  removed: { registry: () => ({ agents: agents.filter(agent => agent.id !== 2), providers, chats: chats() }), act: ['chat', 12] }, // orphan
  conversation: { registry: full, act: ['chat', 12] },                                // chat:12
  chat: { registry: full, act: ['chat', 11] },                                        // chat:11
  reasoning: { registry: full, act: ['chat', 11], upto: 2 },                          // chat:11,upto:2,thoughts
  plan: { registry: full, act: ['chat', 11], upto: 3 },                               // chat:11,upto:3
  tools: { registry: full, act: ['chat', 11], upto: 6 },                              // chat:11,upto:6
  answer: { registry: full, act: ['chat', 11], upto: 7 },                             // chat:11,upto:7
  filechange: { registry: full, act: ['chat', 11], upto: 8 },                         // chat:11,upto:8
  working: { registry: full, act: ['chat', 11], upto: 7, working: true },             // chat:11,upto:7,streaming
  newchat: { registry: full, act: ['newchat', 1] },                                   // newchat:1
  typed: { registry: full, act: ['typed', { agent: 1, text: 'Check the dev branch too', effort: 'High' }] }, // newchat:1,typed:…,effort:high
  info: { registry: full, act: ['info', 1] },                                         // info:1
  add: { registry: full, act: ['add'] },                                              // add
  register: { registry: full, act: ['register'] },                                    // form:remote,fill
  edit: { registry: full, act: ['edit', 2] },                                         // edit:2
  container: { registry: full, act: ['container'] },                                  // form:container
  containerchat: { registry: full, act: ['newchat', 1] },                             // a container agent's turn, polled
};

// What the container form chooses from, as `GET api/choices` lists it (names only)
const choices = {
  images: ['sysadmin:latest', 'ghcr.io/example/coder:1.4'],
  secrets: [{ service: 'github', account: 'deploy-token' }, { service: 'anthropic', account: 'api-key' }],
  skills: ['flying-dice-infra', 'release-notes'],
};
// A container agent's turn: `run` never answers while the agent waits for permission, so only polling shows progress.
const turn = { answered: null };
const permission = () => ({ id: 3, kind: 'permission', title: 'Run kubectl get pods?', detail: 'kubectl get pods', chosen: turn.answered,
  options: [{ id: 'allow', label: 'Allow', kind: 'allow' }, { id: 'reject', label: 'Refuse', kind: 'reject' }] });
const turnChat = (working = true) => ({ id: 21, agent: 1, title: 'Check the cluster', updated: minutes(0), working: working && !turn.answered,
  items: [{ id: 1, kind: 'user', text: 'Check the cluster' },
    { id: 2, kind: 'agent', text: turn.answered ? 'All pods are running.' : 'Looking at the pods…' }, permission()] });

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Replaces `fetch` so the window reads this scenario's data. A document runs one scenario: the window keeps its state in
 *  module scope, so a second one reloads the document to start clean. */
export function install(name) {
  if (globalThis.__agentsScenario) { location.reload(); return; }
  globalThis.__agentsScenario = name;
  // The prototype screenshots are light, so the window is too, whatever the browser's appearance: the two are then in
  // the same state. Framework7's `darkMode: 'auto'` reads this media query.
  const matchMedia = globalThis.matchMedia.bind(globalThis);
  const light = media => ({ matches: false, media, onchange: null, dispatchEvent: () => false,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.matchMedia = query => (/prefers-color-scheme:\s*dark/.test(query) ? light(query) : matchMedia(query));
  const scenario = scenarios[name];
  // Every request the window makes, for the tests: method, path, body and the write header.
  globalThis.__requests = [];
  globalThis.fetch = async (input, init = {}) => {
    const path = new URL(input instanceof Request ? input.url : input, document.baseURI).pathname.replace(/^.*\/api\//, '');
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(init.body) : undefined;
    globalThis.__requests.push({ method, path, body, write: new Headers(init.headers).get('X-Agents-Request') });
    if (path === 'agents' && method === 'POST') return reply({ id: 40, ...body }, 201);
    if (path === 'agents') return reply(scenario.registry());
    if (path === 'choices') return reply(choices);
    if (path === 'chats' && method === 'POST') return reply(turnChat(), 201);
    if (path === 'chats/21/messages') return reply(turnChat());
    if (path === 'chats/21') return reply(turnChat());
    if (path === 'chats/21/run') return new Promise(() => {});
    if (path === 'chats/21/permissions/3') { turn.answered = body.option; return reply({ chat: turnChat() }); }
    const chat = path.match(/^chats\/(\d+)$/);
    if (chat?.[1] === '11') return reply(chat11(scenario));
    if (chat && transcripts[chat[1]]) return reply(transcripts[chat[1]]);
    return reply({ error: 'This story has no data for ' + path + '.' }, 404);
  };
}
