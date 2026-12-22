// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau), so
// the web UI shows what the prototype shows while it is checked against its spec. Times are relative to now, as the
// prototype's are.

const MIN = 60, HOUR = 3600, DAY = 86400;

const agents = [
  { id: 1, kind: 'container', name: 'Claude Code', endpoint: null, folder: '/workspace', image: 'ghcr.io/example/coder:1.4',
    command: 'claude-code-acp', skills_dir: '', env: [], skills: ['release-notes', 'flying-dice-infra'], notes: '' },
  { id: 2, kind: 'remote', name: 'Build Bot', endpoint: 'ws://build.example.com:5424/acp', folder: '/', image: '', command: '',
    skills_dir: '', env: [], skills: [], notes: '' },
  { id: 3, kind: 'program', name: 'Local Helper', endpoint: null, folder: '/Users/sam/Projects', image: '', command: '/usr/local/bin/helper-acp',
    skills_dir: '', env: [], skills: [], notes: '' },
  { id: 4, kind: 'container', name: 'Docs Writer', endpoint: null, folder: '/workspace/docs', image: 'ghcr.io/example/writer:0.9',
    command: 'writer-acp', skills_dir: '', env: [], skills: ['release-notes'], notes: '' },
];

const providers = {
  container: { supported: true }, remote: { supported: true },
  program: { supported: false, reason: 'This node has no restricted program runner for assistants.' },
};

const user = (id, text, at) => ({ id: 'user-' + id, kind: 'user', text, at });
const said = (id, text, at, from) => ({ id: 'agent-' + id, kind: 'agent', text, at, ...(from ? { from } : {}) });
const tool = (id, title, at, from) => ({ id: 'tool-' + id, kind: 'tool', title, at, ...(from ? { from } : {}) });

const chat = (fields, items) => ({ working: false, pinned: false, archived: false, deleted: false, unread: false, muted: false,
  members: [], mode: 'Auto', effort: 'Medium', ...fields, items });

function chats(now) {
  const ago = seconds => new Date(now - seconds * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  return [
    chat({ id: 11, agent: 1, title: 'Fix the failing login test', updated: ago(4 * MIN), pinned: true }, [
      user(1, 'The login test fails on CI but passes locally. Can you find out why?', ago(26 * HOUR)),
      { id: 'plan-2', kind: 'plan', at: ago(26 * HOUR - 40), entries: [
        { content: 'Read the test and the helper it uses', status: 'completed' }, { content: 'Reproduce with TZ=UTC', status: 'completed' },
        { content: 'Fix the expiry maths', status: 'in_progress' }, { content: 'Run the suite', status: 'pending' }] },
      tool('3a', 'Read tests/login.test.ts', ago(6 * MIN)), tool('3b', 'Read src/session.ts', ago(6 * MIN)), tool('3c', 'Ran TZ=UTC npm test', ago(6 * MIN)),
      said(4, 'The token’s expiry is computed with local midnight. Under UTC it is already in the past, so the test fails. Fix: compute expiry from Date.now() and keep the one-hour window. I am applying that now.', ago(5 * MIN)),
      { id: 'permission-5', kind: 'permission', at: ago(4 * MIN), title: 'Run npm test?', detail: 'npm test', chosen: null, options: [
        { id: 'once', label: 'Allow Once', kind: 'allow_once' }, { id: 'always', label: 'Always Allow', kind: 'allow_always' },
        { id: 'no', label: 'Refuse', kind: 'reject' }] },
    ]),
    chat({ id: 12, agent: 2, title: 'Why is the nightly build red?', updated: ago(15 * MIN), unread: true }, [
      user(1, 'Why is the nightly build red?', ago(5 * HOUR)),
      said(2, 'The lint step fails on one unused import in build/cache.ts.', ago(15 * MIN)),
    ]),
    chat({ id: 13, agent: 3, title: 'Summarise this week’s pull requests', updated: ago(HOUR), working: true }, [
      user(1, 'Summarise this week’s pull requests for the release notes.', ago(HOUR)),
      said(2, 'Reading the 14 merged pull requests now. I’ll group them by area and flag anything that changes behaviour.', ago(HOUR)),
    ]),
    chat({ id: 14, agent: 1, title: 'Rename the settings module', updated: ago(5 * HOUR) }, [
      user(1, 'Rename the settings module to preferences and update the imports.', ago(5 * HOUR)),
      said(2, 'Done. I renamed settings/ to preferences/, updated 23 imports and the tests pass.', ago(5 * HOUR)),
    ]),
    chat({ id: 18, agent: 4, title: 'Release 0.4.0 readiness', updated: ago(30 * MIN), members: [1] }, [
      user(1, 'Are we ready to cut 0.4.0?', ago(50 * MIN)),
      said(2, 'CI is green on `main` and the nightly build passed. I can tag it whenever you’re ready.', ago(49 * MIN), 1),
      said(3, 'The release notes are drafted. Two merge requests still need notes: the DNS module and the new Chats app.', ago(48 * MIN), 4),
      said(4, 'I’ll add those now.', ago(47 * MIN), 4),
      user(5, 'Thanks both. Tag it once the notes are in.', ago(31 * MIN)),
      said(6, 'Notes are in. Tagging `v0.4.0` now.', ago(30 * MIN), 1),
    ]),
    chat({ id: 17, agent: 1, title: 'How do we cut a release?', updated: ago(2 * HOUR) }, [
      user(1, 'How do we cut a release?', ago(2 * HOUR)),
      said(2, [
        '## Cutting a release', '',
        'Releases come from `main` and carry **one version for every app**. It takes about *ten minutes*.', '',
        '1. Make sure CI is green on `main`.', '2. Bump the version in the root `package.json`.', '3. Tag the commit and push the tag.', '',
        '```bash', 'git tag v0.4.0', 'git push origin v0.4.0', '```', '',
        'The pipeline then:', '', '- builds every app,', '- seals each into its package,', '- publishes the release.', '',
        'See the [release guide](https://example.com/releases) for rollbacks.',
      ].join('\n'), ago(2 * HOUR)),
    ]),
    chat({ id: 15, agent: 2, title: 'Cache the dependency install', updated: ago(3 * DAY), archived: true }, [
      user(1, 'Can we cache the dependency install in CI?', ago(3 * DAY)),
      said(2, 'Yes: keying the cache on the lockfile cuts the install from 3 minutes to 20 seconds. I’ve opened a merge request.', ago(3 * DAY)),
    ]),
    chat({ id: 16, agent: 1, title: 'Old migration notes', updated: ago(6 * DAY), deleted: true }, [
      user(1, 'Collect the notes from the old migration.', ago(6 * DAY)),
      said(2, 'The notes are in docs/migrations/2024.md. Nothing in them is still open.', ago(6 * DAY)),
    ]),
  ];
}

// Each page owns its board. Only a subsequent read can deliver a simulated assistant reply.
export function chatsApi(at = Date.now()) {
  let all = chats(at);
  let nextId = Math.max(...all.map(c => c.id)) + 1;
  const date = new Date(at).toISOString();
  const summary = ({ items, ...rest }) => rest;
  function respond(method, path, body) {
    if (method === 'GET' && path === 'agents') return { agents, chats: all.map(summary), providers };
    if (method === 'GET' && path === 'choices') return { images: ['sysadmin:latest', 'ghcr.io/example/coder:1.4'], secrets: [], skills: ['flying-dice-infra', 'release-notes'] };
    if (method === 'POST' && path === 'chats') {
      const created = chat({ id: nextId++, agent: body.agent, title: body.text, updated: date, working: true },
        [user(1, body.text, date)]);
      all.push(created);
      return created;
    }
    const match = path.match(/^chats\/(\d+)(?:\/(messages|run|cancel))?$/);
    if (!match) return;
    const found = all.find(c => c.id === Number(match[1]));
    if (!found) return { status: 404, body: { error: 'There is no such chat.' } };
    if (method === 'POST') {
      if (match[2] === 'messages') {
        found.items.push(user(found.items.length + 1, body.text, date));
        found.working = true;
        found.updated = date;
        return found;
      }
      if (match[2] === 'run') return found;
      if (match[2] === 'cancel') {
        found.working = false;
        return { chat: found };
      }
    }
    if (match[2]) return;
    if (method === 'GET') return found;
    if (method === 'PATCH') { Object.assign(found, body); return found; }
    if (method === 'DELETE') { all = all.filter(c => c !== found); return { ok: true }; }
  }
  return (method, path, body) => structuredClone(respond(method, path, body));
}
