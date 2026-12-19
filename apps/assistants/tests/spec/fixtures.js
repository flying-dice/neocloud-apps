// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (apps/chats/app/main.luau,
// which Assistants shares), so the web UI shows what the prototype shows while it is checked against its spec.
// Writes succeed and change nothing.
const secret = label => { const [service, account] = label.split(' · '); return { service, account }; };
const env = (secrets = [], variables = []) => [
  ...secrets.map(label => ({ name: (label.replace(' · ', '_')).toUpperCase().replace(/[^A-Z0-9]+/g, '_'), secret: secret(label) })),
  ...variables.map(text => ({ name: text.split('=')[0], value: text.split('=').slice(1).join('=') })),
];
const base = { endpoint: null, image: '', command: '', skills_dir: '', env: [], skills: [], notes: '' };

const agents = [
  { ...base, id: 1, kind: 'container', name: 'Claude Code', image: 'ghcr.io/example/coder:1.4', command: 'claude-code-acp', folder: '/workspace',
    env: env(['anthropic · api-key']), skills: ['release-notes'] },
  { ...base, id: 2, kind: 'remote', name: 'Build Bot', endpoint: 'ws://build.example.com:5424/acp', folder: '/',
    notes: 'Runs on the build server. Ask it about CI and nightlies.' },
  { ...base, id: 3, kind: 'program', name: 'Local Helper', command: '/usr/local/bin/helper-acp', folder: '/Users/sam/Projects' },
  { ...base, id: 4, kind: 'container', name: 'Docs Writer', image: 'ghcr.io/example/writer:0.9', command: 'writer-acp', folder: '/workspace/docs',
    skills: ['release-notes'] },
  { ...base, id: 5, kind: 'container', name: 'Infra Sysadmin', image: 'sysadmin:latest', command: 'sysadmin-acp', folder: '/srv',
    env: env(['github · deploy-token'], ['GITLAB_HOST=gitlab.example.com']), skills: ['flying-dice-infra'] },
  { ...base, id: 6, kind: 'remote', name: 'Review Assistant', endpoint: 'wss://review.example.com/acp', folder: '/' },
];

const providers = {
  container: { supported: true }, remote: { supported: true },
  program: { supported: false, reason: 'This node has no restricted program runner for assistants.' },
};

/** Answers the app's requests (check.js openScreen's `api`). */
export function assistantsApi() {
  return (method, path) => {
    if (method === 'GET' && path === 'agents') return { agents, chats: [], providers };
    if (method === 'GET' && path === 'choices') return {
      images: ['sysadmin:latest', 'ghcr.io/example/coder:1.4', 'ghcr.io/example/writer:0.9'],
      secrets: [secret('github · deploy-token'), secret('anthropic · api-key')], skills: ['flying-dice-infra', 'release-notes'] };
    const logs = path.match(/^agents\/(\d+)\/logs$/);
    if (logs) {
      const agent = agents.find(a => a.id === Number(logs[1]));
      return { lines: [`[01:02:11] starting ${agent.command}`, '[01:02:12] listening on stdio (ACP 1)', `[01:02:15] session 7f3a opened in ${agent.folder}`,
        '[01:02:19] tool: Read README.md', '[01:02:24] tool: Bash git status', '[01:02:31] turn ended (stop: end_turn)'] };
    }
    if (method !== 'GET') return { ok: true };
    return undefined;
  };
}
