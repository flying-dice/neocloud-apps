// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (src/types.ts), so the
// web UI shows what the prototype shows while it is checked against its spec. Each screen's `web.api` names a
// scenario, as the prototype's launch arguments set its state. Writes survive subsequent reads in this screen.
const FOLDER_GONE = 'The folder is not there.';

const sampleSites = () => [
  { id: 1, name: 'Blog', folder: '/Users/me/Sites/blog', port: 8081, hostnames: ['blog.home'], enabled: true },
  { id: 2, name: 'Docs', folder: '/Users/me/Sites/docs', port: 0, hostnames: ['docs.home', 'handbook.home'], enabled: true },
  { id: 3, name: 'Photos', folder: '/Users/me/Sites/photos', port: 8083, hostnames: [], enabled: false },
  { id: 4, name: 'Portfolio', folder: '/Users/me/Sites/portfolio', port: 8090, hostnames: [], enabled: true },
  { id: 5, name: 'Status', folder: '/Users/me/Sites/status', port: 8084, hostnames: ['status.home'], enabled: true },
  { id: 6, name: 'Shop', folder: '/Users/me/Sites/shop', port: 0, hostnames: ['shop.home'], enabled: false },
  { id: 7, name: 'Wiki', folder: '/Users/me/Sites/wiki', port: 8086, hostnames: ['wiki.home'], enabled: true },
  { id: 8, name: 'Recipes and Kitchen Notes from the Allotment', folder: '/Users/me/Sites/recipes', port: 8087, hostnames: [], enabled: true },
  { id: 9, name: 'Demo', folder: '/Users/me/Sites/demo', port: 8088, hostnames: [], enabled: false },
];

/** The folders this machine's Docker sees; a site that is on and whose folder isn't one of them says so. */
const DISK = new Set(['/Users/me/Sites/blog', '/Users/me/Sites/docs', '/Users/me/Sites/photos', '/Users/me/Sites/status',
  '/Users/me/Sites/shop', '/Users/me/Sites/wiki', '/Users/me/Sites/recipes', '/Users/me/Sites/demo']);
const withProblem = site => ({ ...site, problem: site.enabled && !DISK.has(site.folder) ? FOLDER_GONE : null });

const SAMPLE_LOG = [
  '192.168.1.24 - - [30/Nov/2026:09:14:02 +0000] "GET / HTTP/1.1" 200 5120 "-" "Safari/18"',
  '192.168.1.24 - - [30/Nov/2026:09:14:02 +0000] "GET /style.css HTTP/1.1" 200 2210 "-" "Safari/18"',
  '192.168.1.31 - - [30/Nov/2026:09:15:40 +0000] "GET /favicon.ico HTTP/1.1" 404 153 "-" "Chrome/131"',
  '192.168.1.24 - - [30/Nov/2026:09:16:11 +0000] "GET /posts/hello/ HTTP/1.1" 200 3894 "-" "Safari/18"',
  '192.168.1.40 - - [30/Nov/2026:09:18:57 +0000] "GET /recipes/bread/ HTTP/1.1" 200 6120 "-" "Firefox/133"',
  '2026/11/30 09:19:03 [error] 29#29: *14 open() "/srv/status/missing.html" failed (2: No such file or directory)',
];

/** The board a scenario starts from, as the prototype's launch arguments set it (Sources/PagesApp.swift). */
function board(scenario) {
  let sites = sampleSites();
  const server = { state: 'running', host: 'studio.local', current: true, rebuilding: false, sharedPort: 80, docker: null, dockerAnswering: true, problem: null };
  if (scenario === 'empty' || scenario === 'unavailable') { sites = []; server.state = 'absent'; }
  if (scenario === 'all-off') { sites = sites.map(site => ({ ...site, enabled: false })); server.state = 'absent'; }
  if (scenario === 'stopped') server.state = 'stopped';
  if (scenario === 'rebuilding') server.rebuilding = true;
  if (scenario === 'docker-down') { server.dockerAnswering = false; server.current = false; }
  return { hosting: scenario !== 'unavailable', server, sites: sites.map(withProblem) };
}

/** A fixture API for one screen: `api(method, path, body)` as openScreen (packages/tooling/prototype-spec) calls it. */
export function pagesApi(scenario) {
  const state = board(scenario);
  let nextId = Math.max(0, ...state.sites.map(site => site.id)) + 1;
  function rebuild() {
    for (const site of state.sites) site.problem = state.server.docker ? null : withProblem(site).problem;
    const serving = state.sites.some(site => site.enabled && !site.problem);
    Object.assign(state.server, { state: serving ? 'running' : 'absent', current: true, problem: null, dockerAnswering: true });
    return state.server;
  }
  let boardReads = 0, logReads = 0;
  const never = () => new Promise(() => {});
  return async (method, path, body) => {
    if (path === 'workspace/sites' && method === 'GET') {
      // A refresh after the first fails: the list says its sites may be out of date.
      if (scenario === 'stale' && boardReads++ > 0) return { status: 500, body: { error: 'The node didn’t answer.' } };
      return structuredClone(state);
    }
    if (path === 'workspace/log' && method === 'GET') {
      // A read after the first fails: the log keeps what it said last.
      if (scenario === 'log-failed' && logReads++ > 0) return { status: 500, body: { error: 'Docker didn’t answer.' } };
      return { lines: state.server.state === 'absent' ? [] : SAMPLE_LOG };
    }
    if (path === 'workspace/sites' && method === 'POST') {
      if (scenario === 'missing-folder' && !DISK.has(body.folder)) return { status: 422, body: { error: FOLDER_GONE, field: 'folder' } };
      const site = { id: nextId++, enabled: true, ...body };
      state.sites.push(site);
      return { site, server: rebuild() };
    }
    const id = Number(path.match(/^workspace\/sites\/(\d+)$/)?.[1]);
    const site = state.sites.find(entry => entry.id === id);
    if (site && method === 'PATCH') {
      // `hold`: the server is still being rebuilt, so the change is never answered (the site stays turning on or off).
      if (scenario === 'hold') return never();
      Object.assign(site, body);
      return { site, server: rebuild() };
    }
    if (site && method === 'DELETE') {
      state.sites.splice(state.sites.indexOf(site), 1);
      return { removed: 1, server: rebuild() };
    }
    if (path === 'workspace/settings' && method === 'PUT') {
      Object.assign(state.server, body);
      return { server: rebuild() };
    }
    if (path === 'workspace/server' && method === 'POST') return { server: rebuild() };
    return undefined;
  };
}
