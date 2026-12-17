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

const transcripts = {
  11: { id: 11, agent: 1, title: 'Fix the failing login test', working: false, items: [
    { id: 1, kind: 'user', text: 'The login test fails on CI but passes locally. Can you find out why?' },
    { id: 2, kind: 'plan', title: 'Plan', steps: [
      { text: 'Read the test and the helper it uses', state: 'done' }, { text: 'Reproduce with TZ=UTC', state: 'done' },
      { text: 'Fix the expiry maths', state: 'active' }, { text: 'Run the suite', state: 'todo' }] },
    { id: 3, kind: 'tool', title: 'Read tests/login.test.ts' }, { id: 4, kind: 'tool', title: 'Read src/session.ts' },
    { id: 5, kind: 'tool', title: 'Ran TZ=UTC npm test' },
    { id: 6, kind: 'agent', text: 'The token’s expiry is computed with local midnight. Under UTC it is already in the past, so the test fails. Fix: compute expiry from Date.now() and keep the one-hour window. I am applying that now.' },
    { id: 7, kind: 'permission', title: 'Run npm test?', detail: 'npm test', options: [
      { id: 'once', label: 'Allow Once', kind: 'allow_once' }, { id: 'always', label: 'Always Allow', kind: 'allow_always' },
      { id: 'no', label: 'Refuse', kind: 'reject_once' }] },
  ] },
  12: { id: 12, agent: 2, title: 'Why is the nightly build red?', working: false, items: [
    { id: 1, kind: 'user', text: 'Why is the nightly build red?' },
    { id: 2, kind: 'agent', text: 'The lint step fails on one unused import in build/cache.ts.' },
  ] },
};

/** What each whole-app story shows: its registry, and the chat it opens (the prototype's `--keys`). */
export const scenarios = {
  chat: { open: 11, registry: () => ({ agents, providers, chats: chats() }) },          // chat:11
  list: { open: null, registry: () => ({ agents, providers, chats: chats() }) },        // col:sidebar
  empty: { open: null, registry: () => ({ agents: [], providers, chats: [] }) },        // empty
  removed: { open: 12, registry: () => ({ agents: agents.filter(agent => agent.id !== 2), providers, chats: chats() }) }, // orphan
};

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
  globalThis.fetch = async input => {
    const path = new URL(input instanceof Request ? input.url : input, document.baseURI).pathname.replace(/^.*\/api\//, '');
    if (path === 'agents') return reply(scenario.registry());
    const chat = path.match(/^chats\/(\d+)$/);
    if (chat && transcripts[chat[1]]) return reply(transcripts[chat[1]]);
    return reply({ error: 'This story has no data for ' + path + '.' }, 404);
  };
}
