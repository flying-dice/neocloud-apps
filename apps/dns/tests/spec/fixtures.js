// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau and
// src/types.ts), so the web UI shows what the prototype shows while it is checked against its spec. `scenario` (a
// screen's `web.scenario` in screens.json) sets the server's state as the prototype's `-state` does, or the names.
const records = [
  { name: 'host2.home', address: '192.168.1.52', subdomains: false },
  { name: 'host10.home', address: '192.168.1.60', subdomains: false },
  { name: 'lab.home', address: '10.0.0.5', subdomains: true },
  { name: 'media-server-livingroom.home', address: '192.168.1.40', subdomains: false },
  { name: 'nas.home', address: '192.168.1.10', subdomains: false },
  { name: 'nas.home', address: 'fd00::10', subdomains: false },
  { name: 'plex.home', address: '192.168.1.20', subdomains: false },
  { name: 'plex.home', address: '192.168.1.21', subdomains: false },
  { name: 'plex.home', address: 'fd00::20', subdomains: false },
  { name: 'printer.home', address: '192.168.1.30', subdomains: false },
];

const answering = {
  supported: true, enabled: true, state: 'running', port: 53, current: true, busy: null, docker_reachable: true,
  docker: { address: null, version: '27.3.1', image: 'coredns/coredns:1.11.3' }, problem: null, capabilities: ['control', 'log', 'docker'],
};

/** The server in each of the prototype's states (DnsApp.swift's -state). */
const SERVERS = {
  off: { enabled: false, state: 'absent' },
  turningOn: { busy: 'on' },
  turningOff: { enabled: false, busy: 'off' },
  remaking: { busy: 'remaking' },
  notRunning: { state: 'stopped', problem: 'Port 53 is already taken on this machine.' },
  olderSettings: { current: false },
  restarting: { state: 'restarting' },
  docker: { docker_reachable: false, docker: { address: 'tcp://192.168.1.5:2375', version: null, image: 'coredns/coredns:1.11.3' } },
  unavailable: { supported: false, enabled: false, state: 'absent', capabilities: [] },
};

const log = port => [
  '[INFO] plugin/reload: Running configuration SHA512 = 9f2c41e07b5d',
  `.:${port}`,
  'CoreDNS-1.11.3',
  'linux/arm64, go1.22.7, a6338e9',
];

// The prototype also models Docker, server controls and log reads. The embedded resolver in app/main.luau
// advertises no such capabilities. Never contact a real engine or resolver in these tests.
export function dnsApi(scenario) {
  let reads = 0;
  const server = structuredClone({ ...answering, ...SERVERS[scenario] });
  const settings = { port: 53, upstream: '1.1.1.1, 9.9.9.9', log_every: false };
  const held = scenario === 'empty' ? [] : structuredClone(records);
  const board = () => structuredClone({
    server, settings, records: held, upstream: settings.upstream ? settings.upstream.split(', ') : [],
  });
  const find = ({ name, address }) => held.findIndex(item => item.name === name && item.address === address);
  const refuse = error => ({ status: 409, body: { error } });

  function api(method, path, body) {
    if (method === 'GET' && path === 'board') {
      if (scenario === 'removedElsewhere' && ++reads === 2) held.splice(6, 1);
      return board();
    }
    if (method === 'GET' && path === 'log') return { lines: server.enabled ? log(settings.port) : null };
    if (method === 'POST' && path === 'records') {
      if (find(body) >= 0) return refuse('That name and address are already held.');
      if (held.length >= 500) return refuse('Remove a record before adding more than 500.');
      held.push(structuredClone(body));
      return { status: 201, body };
    }
    if (method === 'DELETE' && path === 'records') {
      const index = find(body);
      if (index < 0) return { status: 404, body: { error: 'There is no such record.' } };
      held.splice(index, 1);
      return { removed: 1 };
    }
    if (method === 'PUT' && path === 'settings/port') settings.port = server.port = Number(body.value);
    else if (method === 'PUT' && path === 'settings/upstream') settings.upstream = body.value;
    else if (method === 'PUT' && path === 'settings/log_every') settings.log_every = body.value;
    else if (method === 'PUT' && path === 'docker') {
      server.docker = { ...answering.docker, address: body.address || null };
      server.docker_reachable = true;
    } else if (method === 'PUT' && path === 'server' || method === 'POST' && path === 'server/retry') {
      const enabled = path === 'server/retry' || body.enabled;
      Object.assign(server, { enabled, state: enabled ? 'running' : 'absent', problem: null, current: true });
    } else return undefined;
    return board();
  }
  return Object.assign(api, { board });
}
