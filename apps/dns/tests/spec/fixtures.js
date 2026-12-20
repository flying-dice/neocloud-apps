// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau and
// src/types.ts), so the web UI shows what the prototype shows while it is checked against its spec. `scenario` (a
// screen's `web.scenario` in screens.json) sets the server's state as the prototype's `-state` does, or the names.
// Writes succeed and change nothing.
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

/** Answers the app's requests (check.js openScreen's `api`). */
export function dnsApi(scenario) {
  let reads = 0;
  const server = { ...answering, ...SERVERS[scenario] };
  const settings = { port: 53, upstream: '1.1.1.1, 9.9.9.9', log_every: false };
  return (method, path) => {
    if (method === 'GET' && path === 'board') {
      reads += 1;
      let shown = scenario === 'empty' ? [] : records;
      // Name 7 (plex.home at 192.168.1.20) is removed elsewhere after the first read (story 015).
      if (scenario === 'removedElsewhere' && reads > 1) shown = records.filter((_, index) => index !== 6);
      return { server, upstream: settings.upstream.split(', '), records: shown, settings };
    }
    if (method === 'GET' && path === 'log') return { lines: scenario === 'off' ? null : log(settings.port) };
    if (method === 'POST' && path === 'records') return { status: 201, body: records[0] };
    if (method !== 'GET') return { server, upstream: settings.upstream.split(', '), records, settings, removed: 1 };
    return undefined;
  };
}
