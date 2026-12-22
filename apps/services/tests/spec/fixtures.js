// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau, and the
// change routes in src/api.ts), so the web UI shows what the prototype shows while it is checked against its spec.
// Each scenario owns its inventory. Changes survive detail reads and polling.
//
// Fixtures (a screen's `web.fixture`): ready (the default), loading (no answer yet), nomanager (no usable service
// manager), empty (a manager with no services), stale (the first reading answers at 09:38, later ones fail), readonly
// (a manager that only reports), refused (every change is not allowed), removed (nginx has gone at the next refresh),
// nofailures (backup-sync is running).
const service = (label, description, active, detail, enabled, restart, program, args = [], folder = '', environment = [], user = '', extra = {}) => ({
  unit: label + '.service', ok: true, ...(description === null ? {} : { description }), active, detail,
  ...(enabled === null ? {} : { enabled }), restart_policy: restart, program, arguments: args, working_directory: folder, environment, user,
  defined_in: `/etc/systemd/system/${label}.service`, ...extra,
});

function sample() {
  return [
    service('nginx', 'Web server and reverse proxy', 'active', 'Up 3 days', 'enabled', 'on-failure', '/usr/sbin/nginx', ['-g', 'daemon off;'], '/', ['NGINX_ENV', 'TZ'], 'www-data'),
    service('postgres', 'Database server for the notes and projects apps', 'active', 'Up 12 days', 'enabled', 'always', '/usr/lib/postgresql/16/bin/postgres',
      ['-D', '/var/lib/postgresql/16/main'], '/var/lib/postgresql', ['PGDATA'], 'postgres'),
    service('backup-sync', 'Copies the nightly backup to the second disk', 'failed', 'Exited with code 1 at 02:14', 'enabled', 'on-failure',
      '/usr/local/bin/backup-sync', ['--target', '/mnt/backup'], '/var/lib/backup', ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'], 'backup'),
    service('cron-reports', 'Weekly usage report mailer', 'inactive', 'Stopped yesterday', 'disabled', 'never', '/opt/reports/run', [], '/opt/reports', [], 'reports'),
    service('redis', 'In-memory cache', 'activating', 'Waiting for the socket', 'enabled', 'always', '/usr/bin/redis-server', ['/etc/redis/redis.conf'], '/var/lib/redis', [], 'redis'),
    service('metrics-agent', 'Sends host metrics to the dashboard every 15 seconds', 'active', 'Up 6 hours', 'enabled', 'on-failure',
      '/usr/local/bin/metrics-agent', ['--interval', '15s'], '/', ['METRICS_TOKEN'], 'metrics'),
    service('print-spooler', 'Queues documents for the office printer', 'active', 'Paused by an administrator', 'enabled', 'on-failure',
      '/usr/sbin/cupsd', ['-f'], '/', [], 'root', { sub: 'paused' }),
    // The manager keeps whether it starts automatically but didn't report it, and can't keep a restart policy.
    { unit: 'legacy-vpn.service', ok: true, description: '', active: 'inactive', restart_policy: 'unsupported', program: '/opt/vpn/bin/vpnd', arguments: [], environment: [],
      defined_in: '/etc/systemd/system/legacy-vpn.service' },
    service('sshd', 'Remote login', 'inactive', 'Stopped 2 hours ago', 'enabled', 'always', '/usr/sbin/sshd', ['-D'], '/', [], 'root'),
    service('docker-helper', 'Prunes unused container images each night', 'deactivating', 'Waiting for the program to exit', 'disabled', 'never',
      '/usr/local/bin/docker-helper', ['prune'], '/', [], 'root'),
    service('worker2', 'Queue worker for the projects app', 'active', 'Up 2 days', 'enabled', 'always', '/opt/projects/bin/worker', ['--queue', '2'], '/opt/projects', [], 'projects'),
    service('worker10', 'Queue worker for the projects app', 'active', 'Up 2 days', 'enabled', 'always', '/opt/projects/bin/worker', ['--queue', '10'], '/opt/projects', [], 'projects'),
    { unit: 'unreadable-unit.service', ok: false, error: 'Couldn’t read this unit: permission denied', defined_in: '/etc/systemd/system/unreadable-unit.service' },
  ];
}

const SUMMARY = ['unit', 'ok', 'error', 'description', 'active', 'sub', 'detail', 'enabled'];
const summary = record => Object.fromEntries(Object.entries(record).filter(([key]) => SUMMARY.includes(key)));
const wait = seconds => new Promise(resolve => setTimeout(resolve, seconds * 1000));

/** The API as the screen's fixture answers it. `now` is when the prototype started (ms since 1970). */
export function servicesApi(now, fixture = 'ready') {
  let services = sample();
  if (fixture === 'empty') services = [];
  if (fixture === 'nofailures') Object.assign(services.find(s => s.unit === 'backup-sync.service'), { active: 'active', detail: 'Up 5 hours' });
  const manager = { available: true, kind: 'systemd', changes: fixture !== 'readonly', keeps_delay: true };
  // The prototype's stale reading: 09:38 on the day it ran.
  const staleAt = new Date(now); staleAt.setHours(9, 38, 0, 0);
  let lists = 0;
  const find = unit => services.find(s => s.unit === unit);

  const api = async (method, path, body) => {
    if (fixture === 'loading') return new Promise(() => {});
    if (fixture === 'nomanager') return { status: 503, body: { status: 'unavailable', code: 'service-provider-unavailable',
      error: 'This machine has no service manager running (systemd isn’t booted), so there are no services to show.' } };
    const [, unit, verb] = path.match(/^services(?:\/([^/]+))?(?:\/([^/]+))?$/) ?? [];
    if (path !== 'services' && !unit) return undefined;
    if (method === 'GET' && !unit) {
      lists += 1;
      if (fixture === 'stale' && lists > 1) return { status: 502, body: { error: 'The node didn’t answer.' } };
      if (fixture === 'removed' && lists > 1) services = services.filter(s => s.unit !== 'nginx.service');
      return { manager, services: services.map(summary), ...(fixture === 'stale' ? { read_at: staleAt.toISOString() } : {}) };
    }
    const name = unit && decodeURIComponent(unit);
    if (method === 'GET') return find(name) ?? { status: 404, body: { error: `${name} is not there any more.`, code: 'not_found' } };
    // The changes: refused where the machine doesn't allow them.
    if (fixture === 'refused' || fixture === 'readonly') return { status: 403, body: { error: 'Permission denied.', code: 'permission_denied' } };
    if (method === 'POST' && !unit) {
      const added = { unit: body.label + '.service', ok: true, description: body.description, active: 'inactive', detail: 'Registered just now',
        enabled: body.enabled, restart_delay: body.restart_delay, restart_policy: body.restart_policy, program: body.program, arguments: body.arguments,
        working_directory: body.working_directory, environment: body.environment.map(line => line.split('=')[0]), user: 'root',
        defined_in: `/etc/systemd/system/${body.label}.service` };
      services.push(added);
      return added;
    }
    const record = find(name);
    if (!record) return { status: 404, body: { error: `${name} is not there any more.`, code: 'not_found' } };
    if (method === 'DELETE') {
      services = services.filter(s => s !== record);
      return {};
    }
    if (method === 'PATCH') return Object.assign(record, body);
    if (method === 'POST' && verb) {
      // The operating system takes its time: the page says what is happening meanwhile.
      await wait(3);
      if (verb === 'stop') return Object.assign(record, { active: 'inactive', sub: undefined, detail: 'Stopped just now' });
      if (record.unit === 'backup-sync.service') return Object.assign(record, { active: 'failed', detail: 'Exited with code 1 just now' });
      return Object.assign(record, { active: 'active', sub: undefined, detail: verb === 'start' ? 'Up a few seconds' : 'Restarted just now' });
    }
    return undefined;
  };
  api.snapshot = () => structuredClone(services);
  return api;
}
