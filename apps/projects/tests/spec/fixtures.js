// The prototype's sample data (requirements/prototype/Sources/Model.swift, sampleStore) in the API's shapes
// (app/main.luau's GET workspace), so the web UI shows what the prototype shows while it is checked against its spec.
// Times count back from when the prototype started. Writes persist through polling.
//
// `fixtures` (a screen's web.fixtures): empty (no projects), slow (the workspace never arrives), move-fails (changing an
// issue answers 500), agent-writes-page-4 and page-4-deleted (once the person has typed, `afterSteps()` makes the next
// GET workspace carry an agent's write of page 4, or leave it out, as the app's change feed delivers one).
const MIN = 60_000;

const LONG = {
  projectName: 'The Quarterly Website Redesign And Migration Programme 2027',
  url: 'https://example.com/docs/a/very/long/path/without/any/break/in/it/at/all/and/more/please',
  unbroken: 'Unbroken'.repeat(12),
  issueTitle: 'Intermittent failure when the checkout page loads https://example.com/shop/checkout/step-two/payment/confirm?session=abcdef0123456789 and the footer links disappear',
  wordTitle: 'Unbroken'.repeat(12) + ' title with no spaces in its first word',
  pageTitle: 'Quarterly planning notes for the website redesign and the migration of the blog to the new template and hosting',
  subpageTitle: 'Decisions about the footer, the cookie banner, the pricing page and the redirect map',
  code: 'let result = try await client.send(request, retries: 3, timeout: .seconds(30), headers: ["X-Trace": traceID])',
};
LONG.pageBody = `Read ${LONG.url} first.\n\n## A long unbroken line\n${LONG.unbroken} ends here.\n\n\`\`\`\n${LONG.code}\n\`\`\`\n\nThe code above keeps its line and scrolls inside its box; this text wraps.`;

const LAUNCH_PLAN = 'Soft launch on a Tuesday, then tell the newsletter.\n\n## Steps\n- Freeze the copy\n- Run the link checker\n- Switch the DNS\n\n```\ndig +short example.com\n```';

/** The sample workspace, its times counting back from `at`. */
export function sampleWorkspace(at = Date.now()) {
  const when = minutes => new Date(at - minutes * MIN).toISOString();
  const projects = [
    { id: 1, name: 'Website', key: 'WEB' }, { id: 2, name: 'Mobile App', key: 'APP' }, { id: 3, name: 'Home Lab', key: 'LAB' },
    { id: 4, name: 'Garden', key: 'GDN' }, { id: 5, name: LONG.projectName, key: 'LONGK' },
  ];
  const counters = {};
  const issues = [];
  const issue = (project, title, status, priority, type, description, ago) => {
    const p = projects.find(x => x.key === project);
    counters[project] = (counters[project] ?? 0) + 1;
    issues.push({ id: issues.length + 1, project_id: p.id, key: `${project}-${counters[project]}`, title, description, type, priority, status, updated: when(ago) });
  };
  issue('WEB', 'Fix the footer links', 'todo', 'high', 'bug', 'The Privacy and Terms links in the footer both open the home page.', 12);
  issue('WEB', 'Write the pricing copy', 'todo', 'medium', 'task', 'Three tiers, one sentence each.', 190);
  issue('WEB', 'Choose a hero image', 'todo', 'low', 'story', '', 2900);
  issue('WEB', 'Move the blog to the new template', 'doing', 'high', 'story', 'Keep the old addresses working.', 45);
  issue('WEB', 'Compress the team photos', 'doing', 'medium', 'task', '', 600);
  issue('WEB', 'Set up analytics', 'done', 'medium', 'task', '', 4400);
  issue('WEB', 'Register the domain', 'done', 'low', 'task', '', 9000);
  issue('APP', 'Crash when opening settings offline', 'todo', 'high', 'bug', '', 70);
  issue('APP', 'Dark mode for the onboarding screens', 'doing', 'medium', 'story', '', 300);
  issue('APP', 'Update the app icon', 'done', 'low', 'task', '', 1700);
  issue('LAB', 'Replace the failing disk in the NAS', 'todo', 'high', 'task', '', 5);
  issue('LONGK', LONG.issueTitle, 'todo', 'high', 'bug', `Open the checkout, pick express shipping, then reload. The log shows ${LONG.url} and then nothing. ${LONG.unbroken}`, 30);
  issue('LONGK', 'Short one', 'todo', 'medium', 'task', '', 60);
  issue('LONGK', LONG.wordTitle, 'doing', 'medium', 'task', '', 90);
  issue('LONGK', 'Done and dusted', 'done', 'low', 'task', '', 120);

  const pages = [];
  const page = (project, title, body, ago, under) => {
    const p = projects.find(x => x.key === project);
    const parent = under ? pages.find(x => x.project_id === p.id && x.title === under).id : null;
    pages.push({ id: pages.length + 1, project_id: p.id, parent_id: parent, title, body, updated: when(ago), revision: 1 });
  };
  page('WEB', 'Design', 'The site should feel calm and quick. We use **two** typefaces and one accent colour.\n\n## Principles\n- Say less, and mean it\n- One action per screen\n- Keep the footer honest\n\nSee the pages under this one for the details.', 25);
  page('WEB', 'Colours', 'The accent is a deep blue. Body text is near black.\n\n- Accent: blue\n- Surface: white\n- Danger: red', 130, 'Design');
  page('WEB', 'Typography', 'Headlines are semibold. Body text is 17 points.', 3000, 'Design');
  page('WEB', 'Launch plan', LAUNCH_PLAN, 800);
  page('WEB', 'Notes', 'Ideas to sort later.', 7000);
  page('APP', 'Release checklist', 'Bump the version, archive, then upload.\n\n- Bump the version\n- Archive\n- Upload', 400);
  page('LONGK', LONG.pageTitle, LONG.pageBody, 15);
  page('LONGK', LONG.subpageTitle, 'Short body.', 16, LONG.pageTitle);
  return { projects, issues, pages };
}

/** Answers the app's requests (check.js openScreen's `api`): `at` is when the prototype started, `fixtures` the
 *  screen's web.fixtures. `afterSteps()` delivers what an agent did meanwhile. */
export function projectsApi(at = Date.now(), fixtures) {
  let workspace = fixtures === 'empty' ? { projects: [], issues: [], pages: [] } : sampleWorkspace(at);
  const next = Object.fromEntries(Object.entries(workspace).map(([kind, rows]) => [kind, 1 + Math.max(0, ...rows.map(row => row.id))]));
  const numbers = new Map(workspace.projects.map(project => [project.id, workspace.issues.filter(i => i.project_id === project.id).length]));
  const updated = new Date(at).toISOString();
  const add = (kind, fields) => {
    const row = { id: next[kind]++, ...fields };
    workspace[kind].push(row);
    return structuredClone(row);
  };
  const answer = (method, path, body) => {
    if (method === 'GET' && path === 'workspace') return fixtures === 'slow' ? new Promise(() => {}) : structuredClone(workspace);
    if (method === 'POST' && path === 'projects') return add('projects', body);
    const create = path.match(/^projects\/(\d+)\/(issues|pages)$/);
    if (method === 'POST' && create) {
      const project = workspace.projects.find(p => p.id === Number(create[1]));
      if (!project) return;
      const project_id = project.id;
      if (create[2] === 'pages') return add('pages', { ...body, project_id, parent_id: body.parent_id || null, updated, revision: 1 });
      const number = (numbers.get(project_id) ?? 0) + 1;
      numbers.set(project_id, number);
      return add('issues', { project_id, key: project.key + '-' + number, title: body.title, description: '',
        type: 'task', priority: 'medium', status: 'todo', updated });
    }
    const item = path.match(/^(issues|pages|projects)\/(\d+)$/);
    if (!item) return;
    const kind = item[1], id = Number(item[2]);
    const row = workspace[kind].find(r => r.id === id);
    if (!row) return;
    if (method === 'DELETE') {
      const removed = new Set([id]);
      // A parent always precedes its children in creation order.
      if (kind === 'pages') for (const p of workspace.pages) if (removed.has(p.parent_id)) removed.add(p.id);
      workspace[kind] = workspace[kind].filter(r => !removed.has(r.id));
      if (kind === 'projects') {
        workspace.pages = workspace.pages.filter(p => p.project_id !== id);
        workspace.issues = workspace.issues.filter(i => i.project_id !== id);
      }
      return { status: 204, body: null };
    }
    if (method !== 'PATCH' || kind === 'projects') return;
    if (kind === 'issues' && fixtures === 'move-fails') return { status: 500, body: { error: 'The node didn’t answer.' } };
    if (kind === 'pages') {
      if (row.revision !== body.revision) return { status: 409, body: { error: 'The page changed.' } };
      Object.assign(row, body, { revision: row.revision + 1, updated });
    } else if (Object.keys(body).some(key => row[key] !== body[key])) Object.assign(row, body, { updated });
    return structuredClone(row);
  };
  answer.afterSteps = () => {
    if (fixtures === 'agent-writes-page-4') workspace = { ...workspace, pages: workspace.pages.map(p => p.id === 4
      ? { ...p, body: LAUNCH_PLAN + '\n\nAn agent added this line.', revision: 2, updated: new Date(at).toISOString() } : p) };
    if (fixtures === 'page-4-deleted') workspace = { ...workspace, pages: workspace.pages.filter(p => p.id !== 4) };
  };
  return answer;
}
