// The prototype's sample Docker (requirements/prototype/Sources/Samples.swift) in the API's shapes (app/main.luau, and
// the routes the web UI uses that the backend doesn't serve yet: README), so the web UI shows what the prototype shows
// while it is checked against its spec. Each test owns its state across reads and writes.
//
// `?scenario=` (requirements/prototype/spec/screens.json) gives a state the prototype gets from a launch argument:
// pulling, unreachable, empty, busy-<id>, gone-<id>, building, limited, stack-failure.

const PORT_IN_USE = 'Error response from daemon: driver failed programming external connectivity on endpoint object-store: Bind for 0.0.0.0:9000 failed: port is already allocated';
const PORT_80_IN_USE = 'Error response from daemon: driver failed programming external connectivity on endpoint app-gateway: Bind for 0.0.0.0:80 failed: port is already allocated';
const UNREACHABLE = 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?';
const LONG_NAME = 'workspace-preview-renderer-for-long-running-branch-builds';
const OPERATIONS = ['list', 'inspect', 'create', 'remove', 'start', 'stop', 'restart', 'logs', 'images', 'volumes', 'networks', 'build'];

const port = (private_port, public_port) => ({ private_port, ...(public_port ? { public_port, ip: '0.0.0.0' } : {}), type: 'tcp' });
const compose = project => ({ 'com.docker.compose.project': project });

const GATEWAY_LOGS = [
  '{"level":"info","ts":1766212862.1,"msg":"using config from file","file":"/etc/caddy/Caddyfile"}',
  '{"level":"info","ts":1766212862.2,"msg":"serving initial configuration"}',
  '{"level":"info","ts":1766212862.4,"logger":"tls","msg":"certificate obtained successfully","identifier":"notes.node.internal"}',
  '{"level":"info","ts":1766216411.9,"logger":"http.log.access","msg":"handled request","request":{"method":"GET","uri":"/"},"status":200}',
  '{"level":"info","ts":1766216415.0,"logger":"http.log.access","msg":"handled request","request":{"method":"GET","uri":"/api/notes"},"status":200}',
];
const DB_LOGS = [
  'PostgreSQL Database directory appears to contain a database; Skipping initialization',
  '2026-12-20 06:41:03.512 UTC [1] LOG:  starting PostgreSQL 17.2 (Debian 17.2-1.pgdg120+1) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14) 12.2.0, 64-bit',
  '2026-12-20 06:41:03.513 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432',
  '2026-12-20 06:41:03.513 UTC [1] LOG:  listening on IPv6 address "::", port 5432',
  '2026-12-20 06:41:03.520 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"',
  '2026-12-20 06:41:03.531 UTC [29] LOG:  database system was shut down at 2026-12-20 06:40:58 UTC',
  '2026-12-20 06:41:03.540 UTC [1] LOG:  database system is ready to accept connections',
  '2026-12-20 07:46:03.611 UTC [27] LOG:  checkpoint starting: time',
  '2026-12-20 07:46:07.902 UTC [27] LOG:  checkpoint complete: wrote 43 buffers (0.3%); 0 WAL file(s) added, 0 removed, 0 recycled; write=4.215 s, sync=0.021 s, total=4.292 s',
];

/** Each container: its list row's fields, then what inspecting it adds, then its logs. */
function containers() {
  const c = (id, name, image, state, status, more = {}) => ({ id: String(id), name, image, state, status, ports: [], labels: {},
    command: [], entrypoint: [], restart_policy: 'unless-stopped', restart_retries: null, health: null, mounts: [], networks: ['bridge'],
    env: [], logs: [], ...more });
  return [
    c(1, 'app-gateway', 'caddy:2.9', 'running', 'Up 3 hours', { labels: compose('web'), command: ['caddy', 'run', '--config', '/etc/caddy/Caddyfile'],
      ports: [port(80, 80), port(443, 443)], networks: ['web_default'], depends_on: ['cache'], logs: GATEWAY_LOGS,
      mounts: [{ type: 'volume', source: 'caddy-config', target: '/config' }, { type: 'bind', source: '/srv/sites', target: '/srv', read_only: true }] }),
    c(2, 'cache', 'valkey:8.1', 'running', 'Up 3 hours', { labels: compose('web'), command: ['valkey-server', '--save', '60', '1'], ports: [port(6379)],
      networks: ['web_default'], logs: ['1:M 20 Dec 2026 06:41:02.118 * Ready to accept connections tcp'] }),
    c(3, 'index-worker', 'atlas-indexer:1.6', 'restarting', 'Restarting (1) 12 seconds ago', { command: ['atlas', 'index', '--watch', '/data'],
      restart_policy: 'on-failure', restart_retries: 5, logs: ['error: index lock held by another process', 'exiting with code 1'] }),
    c(4, 'metrics', 'otel-collector:0.145', 'paused', 'Up 2 days (Paused)', { command: ['--config=/etc/otelcol/config.yaml'], ports: [port(4317, 4317), port(4318, 4318)] }),
    c(5, 'notes-db', 'postgres:17', 'running', 'Up 3 hours (healthy)', { labels: compose('notes'), command: ['postgres'], health: 'Healthy', ports: [port(5432)],
      mounts: [{ type: 'volume', source: 'notes-data', target: '/var/lib/postgresql/data' }], networks: ['notes_default'],
      env: ['POSTGRES_USER=notes', 'POSTGRES_PASSWORD=s3cret-pa55', 'POSTGRES_DB=notes'], logs: DB_LOGS }),
    c(6, 'notes-web', 'neocloud/notes:2.4', 'running', 'Up 3 hours', { labels: compose('notes'), command: ['node', 'server.js'], ports: [port(80, 8080)],
      networks: ['notes_default'], env: ['DATABASE_URL=postgres://notes@notes-db/notes'], depends_on: ['notes-db'], logs: ['listening on :80'] }),
    c(7, 'object-store', 'minio:2026.10', 'exited', 'Exited (0) 2 days ago', { command: ['server', '/data', '--console-address', ':9001'],
      ports: [port(9000, 9000), port(9001, 9001)], mounts: [{ type: 'volume', source: 'minio-data', target: '/data' }],
      logs: ['API: http://172.17.0.4:9000', 'Console: http://172.17.0.4:9001', 'Exiting on signal: terminated'] }),
    c(8, 'redis-dev', 'redis:7.4', 'exited', 'Exited (1) 5 minutes ago', { command: ['redis-server'], ports: [port(6379, 6380)],
      logs: ["# Fatal error, can't open config file '/usr/local/etc/redis/redis.conf': No such file or directory"] }),
    c(9, 'web-2', 'nginx:1.27', 'running', 'Up 20 minutes', { command: ['nginx', '-g', "'daemon off;'"], ports: [port(80, 8082)] }),
    c(10, 'web-10', 'nginx:1.27', 'created', 'Created', { command: ['nginx', '-g', "'daemon off;'"], ports: [port(80, 8090)] }),
    c(11, LONG_NAME, 'registry.node.internal/workspace/preview-renderer:2026.12.16-rc3', 'created', 'Created', { command: ['render', '--serve'] }),
  ];
}

const MB = 1e6;
function images() {
  const i = (id, name, digest, mb, created, containers) => ({ id: String(id), name, digest, size: mb * MB, created, containers });
  return [
    i(1, 'atlas-indexer:1.6', 'sha256:5c1e…9a02', 212, '3 weeks ago', ['index-worker']),
    i(2, 'caddy:2.9', 'sha256:0f7d…c41b', 48, '2 months ago', ['app-gateway']),
    i(3, 'minio:2026.10', 'sha256:a8e2…7710', 175, '2 months ago', ['object-store']),
    i(4, 'neocloud/notes:2.4', 'sha256:91b0…e3f8', 156, '2 hours ago', ['notes-web']),
    i(5, 'nginx:1.27', 'sha256:3d4c…0b9e', 192, '1 month ago', ['web-2', 'web-10']),
    i(6, 'otel-collector:0.145', 'sha256:77aa…5d21', 96, '1 month ago', ['metrics']),
    i(7, 'postgres:17', 'sha256:e1f0…2c6a', 438, '3 weeks ago', ['notes-db']),
    i(8, 'redis:7.4', 'sha256:6b2e…8f13', 117, '5 weeks ago', ['redis-dev']),
    i(9, 'registry.node.internal/workspace/preview-renderer:2026.12.16-rc3', 'sha256:c0de…11aa', 1240, '4 days ago', [LONG_NAME]),
    i(10, 'valkey:8.1', 'sha256:4f9a…d0c7', 41, '6 weeks ago', ['cache']),
    i(11, null, 'sha256:8e3b…a4f0', 210, '2 hours ago', []),
    i(12, null, 'sha256:2a71…93cd', 120, '3 days ago', []),
    i(13, null, 'sha256:f05c…6e18', 80, '2 weeks ago', []),
  ];
}

const volume = (name, created, containers = [], anonymous = false) => ({ name, driver: 'local', created, mountpoint: `/var/lib/docker/volumes/${name}/_data`, anonymous, containers });
const volumes = () => [
  volume('build-cache', '3 weeks ago'), volume('caddy-config', '2 months ago', ['app-gateway']), volume('minio-data', '2 months ago', ['object-store']),
  volume('notes-data', '3 weeks ago', ['notes-db']), volume('9f2c6a01d3e84b7c', '4 days ago', [], true),
];

const network = (name, more) => ({ name, driver: 'bridge', subnet: null, gateway: null, internal: false, attachable: false, builtin: false, containers: [], ...more });
const networks = () => [
  network('bridge', { subnet: '172.17.0.0/16', gateway: '172.17.0.1', builtin: true, containers: ['index-worker', 'metrics', 'object-store', 'redis-dev', 'web-2'] }),
  network('host', { driver: 'host', builtin: true }),
  network('none', { driver: 'null', builtin: true }),
  network('internal-backend', { subnet: '10.20.0.0/16', gateway: '10.20.0.1', internal: true, attachable: true }),
  network('notes_default', { subnet: '172.20.0.0/16', gateway: '172.20.0.1', containers: ['notes-db', 'notes-web'] }),
  network('web_default', { subnet: '172.21.0.0/16', gateway: '172.21.0.1', containers: ['app-gateway', 'cache'] }),
];

const recipes = () => [
  { id: 1, name: 'atlas-indexer:1.7', dockerfile: 'FROM rust:1.83 AS build\nWORKDIR /src\nCOPY . .\nRUN cargo build --release\n\nFROM debian:12-slim\nCOPY --from=build /src/target/release/atlas /usr/local/bin/\nENTRYPOINT ["atlas"]',
    last: { result: 'failed', when: 'Yesterday', error: 'failed to solve: process "/bin/sh -c cargo build --release" did not complete successfully: exit code: 101' },
    output: ['#1 [internal] load build definition from Dockerfile', '#5 [build 3/4] RUN cargo build --release',
      '#5 41.20 error[E0432]: unresolved import `atlas::watch`', '#5 ERROR: process "/bin/sh -c cargo build --release" did not complete successfully: exit code: 101'] },
  { id: 2, name: 'neocloud/notes:dev', dockerfile: 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE 80\nCMD ["node", "server.js"]',
    last: { result: 'succeeded', when: '2 hours ago' },
    output: ['#1 [internal] load build definition from Dockerfile', '#4 [2/5] WORKDIR /app', '#6 [4/5] RUN npm ci --omit=dev',
      '#6 6.912 added 142 packages in 6s', '#8 exporting to image', '#8 naming to docker.io/neocloud/notes:dev done'] },
  { id: 3, name: 'preview-renderer:local', dockerfile: 'FROM registry.node.internal/workspace/preview-renderer:2026.12.16-rc3\nCOPY fonts/ /usr/share/fonts/\n', last: null, output: [] },
];

const ROW_FIELDS = ['id', 'name', 'image', 'state', 'status', 'ports', 'labels', 'pending'];
const row = container => Object.fromEntries(ROW_FIELDS.filter(key => key in container).map(key => [key, container[key]]));
const detail = container => { const { logs, ...rest } = container; return rest; };
const refuse = (status, error, more = {}) => ({ status, body: { error, code: 'docker', ...more } });

/** The API, answering from the samples in the given scenario (`?scenario=…`). */
export function containersApi(scenario = '') {
  const state = { containers: containers(), images: images(), volumes: volumes(), networks: networks(), recipes: recipes(), opened: new Set() };
  let nextContainer = 1 + Math.max(...state.containers.map(c => Number(c.id)));
  let nextRecipe = 1 + Math.max(...state.recipes.map(r => r.id));
  let nextVolume = 1;
  let address = '';
  let pulls = scenario === 'pulling' ? [{ reference: 'postgres:17.2', progress: 0.42 }] : [];
  function transition(container, action) {
    const stopped = action === 'stop';
    container.state = stopped ? 'exited' : 'running';
    container.status = stopped ? 'Exited (0) just now' : 'Up less than a second';
  }
  function remove(container) {
    state.containers = state.containers.filter(c => c !== container);
    for (const resource of [...state.images, ...state.networks, ...state.volumes]) {
      resource.containers = resource.containers.filter(name => name !== container.name);
    }
  }
  // Recreating replaces the old container with a new ID.
  function createContainer(body, replacing) {
    const id = String(nextContainer++);
    const container = {
      ...body, id, name: body.name || 'generated-' + id, logs: [],
      state: body.start ? 'running' : 'created', status: body.start ? 'Up less than a second' : 'Created',
      networks: [body.network], restart_policy: body.restart_policy.name, restart_retries: body.restart_policy.maximum_retry_count,
      ports: body.ports.map(p => ({ private_port: p.container_port, public_port: p.host_port, ip: p.host_ip, type: p.protocol })),
    };
    if (replacing) remove(replacing);
    const used = [
      state.images.find(i => i.name === container.image),
      state.networks.find(n => n.name === body.network),
      ...state.volumes.filter(v => body.mounts.some(m => m.type === 'volume' && m.source === v.name)),
    ];
    for (const resource of used) resource?.containers.push(container.name);
    state.containers.push(container);
    return { container: row(container) };
  }
  const operations = scenario === 'limited' ? ['list', 'inspect'] : OPERATIONS;
  if (scenario === 'empty') state.containers = [];
  if (scenario.startsWith('busy-')) {
    const busy = state.containers.find(c => c.id === scenario.slice(5));
    if (busy) busy.pending = ['running', 'restarting'].includes(busy.state) ? 'stop' : 'start';
  }
  if (scenario === 'stack-failure') {
    for (const c of state.containers) if (c.labels['com.docker.compose.project'] === 'web') { c.state = 'exited'; c.status = 'Exited (0) 10 minutes ago'; }
  }
  const gone = scenario.startsWith('gone-') ? scenario.slice(5) : null;
  const find = id => state.containers.find(c => c.id === id);
  const recipe = id => state.recipes.find(r => r.id === Number(id));

  return (method, path, body) => {
    if (scenario === 'unreachable' && path.startsWith('workspace/')) return refuse(503, UNREACHABLE);
    if (path === 'workspace/docker' && method === 'GET') {
      return { operations, docker: { address, endpoint: 'unix:///var/run/docker.sock', version: '27.4.1' },
        inventory: { images: state.images.length, volumes: state.volumes.length, networks: state.networks.length } };
    }
    if (path === 'workspace/docker' && method === 'PUT') { address = body.address; return { ok: true }; }
    if (path === 'workspace/containers' && method === 'GET') return { containers: state.containers.map(row) };
    if (path === 'workspace/containers' && method === 'POST') {
      // Docker refuses a name in use, as the prototype's "web" (story 007).
      if (body?.name === 'web') return refuse(409, 'Error response from daemon: Conflict. The container name "/web" is already in use.');
      return createContainer(body);
    }
    let match = path.match(/^workspace\/containers\/([^/?]+)(?:\/(\w+))?/);
    if (match) {
      const [, id, action] = match;
      const container = find(id);
      if (!container || (gone === id && state.opened.has(id))) return { status: 404, body: { error: 'No such container.', code: 'not-found' } };
      if (!action && method === 'GET') {
        // Gone once opened (story 020): Docker removes it while its card is open.
        if (gone === id) { state.opened.add(id); remove(container); return { status: 404, body: { error: 'No such container.', code: 'not-found' } }; }
        return { container: detail(container) };
      }
      if (action === 'logs' && method === 'GET') return { lines: container.logs };
      if (method === 'POST' && ['start', 'stop', 'restart'].includes(action)) {
        if (action === 'start' && container.name === 'object-store') return refuse(500, PORT_IN_USE);
        transition(container, action);
        return { container: row(container) };
      }
      if (!action && method === 'PUT') return createContainer(body, container);
      if (!action && method === 'DELETE') { remove(container); return { ok: true }; }
    }
    match = path.match(/^workspace\/stacks\/([^/]+)(?:\/(\w+))?$/);
    if (match) {
      const [, stack, action] = match;
      if (action === 'start' && scenario === 'stack-failure' && stack === 'web') {
        // Docker starts the stack in dependency order: cache is up before app-gateway's port is refused (rule 18).
        const cache = state.containers.find(c => c.name === 'cache');
        Object.assign(cache, { state: 'running', status: 'Up less than a second' });
        return refuse(500, PORT_80_IN_USE, { container: 'app-gateway', started: ['cache'] });
      }
      if (action && method === 'POST') {
        for (const c of state.containers) if (c.labels['com.docker.compose.project'] === stack) transition(c, action);
      }
      if (!action && method === 'DELETE') {
        for (const c of state.containers) if (c.labels['com.docker.compose.project'] === stack) remove(c);
        state.networks = state.networks.filter(n => n.name !== stack + '_default');
      }
      return { ok: true };
    }
    if (path === 'workspace/images' && method === 'GET') {
      return { images: state.images, pulls };
    }
    if (path === 'workspace/images/pull' && method === 'POST') {
      pulls.push({ reference: body.reference, progress: 0.42 });
      return { ok: true };
    }
    if (path === 'workspace/images/pull/cancel' && method === 'POST') {
      pulls = pulls.filter(p => p.reference !== body.reference);
      return { ok: true };
    }
    if (path === 'workspace/images/prune' && method === 'POST') {
      const unused = state.images.filter(i => !i.name && !i.containers.length);
      state.images = state.images.filter(i => !unused.includes(i));
      return { freed: unused.reduce((sum, i) => sum + i.size, 0) };
    }
    if (path === 'workspace/volumes' && method === 'GET') return { volumes: state.volumes };
    if (path === 'workspace/volumes' && method === 'POST') {
      const created = { ...volume(body.name || 'generated-' + nextVolume++, 'now', [], !body.name), driver: body.driver, labels: body.labels };
      state.volumes.push(created);
      return { volume: created };
    }
    if (path === 'workspace/volumes/prune' && method === 'POST') {
      const removed = state.volumes.filter(v => !v.containers.length).map(v => v.name);
      state.volumes = state.volumes.filter(v => v.containers.length);
      return { removed };
    }
    if (path === 'workspace/networks' && method === 'GET') return { networks: state.networks };
    if (path === 'workspace/networks' && method === 'POST') {
      const created = network(body.name, body);
      state.networks.push(created);
      return { network: created };
    }
    const resource = path.match(/^workspace\/(images|networks|volumes)\/([^/]+)$/);
    if (resource && method === 'DELETE') {
      const [, kind, key] = resource;
      state[kind] = state[kind].filter(item => (item.id ?? item.name) !== decodeURIComponent(key));
      return { ok: true };
    }
    if (path === 'recipes' && method === 'GET') return { recipes: state.recipes };
    if (path === 'recipes' && method === 'POST') {
      const created = { ...body, id: nextRecipe++, last: null, output: [] };
      state.recipes.push(created);
      return created;
    }
    match = path.match(/^recipes\/(\d+)(\/build)?$/);
    if (match) {
      const found = recipe(match[1]);
      if (!found) return { status: 404, body: { error: 'This recipe no longer exists.' } };
      if (!match[2] && method === 'GET') return found;
      if (!match[2] && method === 'PUT') return Object.assign(found, body);
      if (!match[2] && method === 'DELETE') {
        state.recipes = state.recipes.filter(r => r !== found);
        return { ok: true };
      }
      // A build that runs until cancelled (story 023), as the prototype's -building.
      if (match[2] && method === 'POST') {
        if (!operations.includes('build')) return { status: 501, body: { error: 'Building an image from a recipe is not supported yet.', code: 'not-supported' } };
        Object.assign(found, { building: true, cancelled: false, output: found.output.slice(0, 3) });
        return { recipe: found };
      }
      if (match[2] && method === 'DELETE') {
        Object.assign(found, { building: false, cancelled: true, output: [...found.output, 'Cancelled.'] });
        return { recipe: found };
      }
    }
    return undefined;
  };
}
