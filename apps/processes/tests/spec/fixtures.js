// The prototype's sample data (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau), so the
// web UI shows what the prototype shows while it is checked against its spec. Each screen's `?scenario=` (screens.json)
// picks the prototype's launch state. A terminated program keeps running, a forced
// one has ended.
const BOOT = '6764b2a1';
const DAY = 86400;
const MB = 1024; // kilobytes in a megabyte

/** One program, as the prototype's Sample.p(…) gives it. */
const p = (pid, ppid, name, user, state, cpu, memMB, vmMB, threads, elapsed, command, exe, refusal = null) => ({
  id: `${BOOT}-${pid}-${pid * 37 + 1200}`, pid, ppid, name, user, state, cpu_percent: cpu,
  rss_kb: Math.round(memMB * MB), vsz_kb: Math.round(vmMB * MB), threads, elapsed_s: elapsed,
  cmdline: command, exe, start_ticks: pid * 37 + 1200, refusal,
});

const processes = () => [
  p(1, null, 'systemd', 'root', 'S', 0.1, 12.4, 166, 1, 3 * DAY + 15120, '/sbin/init splash', '/usr/lib/systemd/systemd', 'permission_denied'),
  p(2, null, 'kthreadd', 'root', 'S', 0, 0, 0, 1, 3 * DAY + 15120, null, null, 'permission_denied'),
  p(331, 1, 'systemd-journald', 'root', 'S', 0.2, 38.1, 92, 1, 3 * DAY + 15100, '/usr/lib/systemd/systemd-journald', '/usr/lib/systemd/systemd-journald', 'permission_denied'),
  p(388, 1, 'neoc', 'neocloud', 'S', 3.2, 186, 2310, 14, 3 * DAY + 15000, '/opt/neocloud/bin/neoc serve --config /etc/neocloud/node.toml', '/opt/neocloud/bin/neoc', 'own_process'),
  p(640, 1, 'dockerd', 'root', 'S', 1.8, 96.3, 2048, 22, 3 * DAY + 14900, '/usr/bin/dockerd -H fd:// --containerd=/run/containerd/containerd.sock', '/usr/bin/dockerd', 'permission_denied'),
  p(702, 1, 'containerd', 'root', 'S', 0.6, 52.8, 1812, 16, 3 * DAY + 14900, '/usr/bin/containerd', '/usr/bin/containerd', 'permission_denied'),
  p(760, 1, 'cron', 'root', 'S', 0, 2.9, 7, 1, 3 * DAY + 14800, '/usr/sbin/cron -f', '/usr/sbin/cron', 'permission_denied'),
  p(820, 1, 'sshd', 'root', 'S', 0, 8.2, 15, 1, 3 * DAY + 14800, 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', '/usr/sbin/sshd', 'permission_denied'),
  p(918, 1, 'nginx', 'root', 'S', 0, 9.6, 54, 1, 2 * DAY + 7200, 'nginx: master process /usr/sbin/nginx -g daemon on; master_process on;', '/usr/sbin/nginx', 'permission_denied'),
  p(919, 918, 'nginx', 'www-data', 'S', 2.1, 21.9, 56, 1, 2 * DAY + 7200, 'nginx: worker process', '/usr/sbin/nginx'),
  p(920, 918, 'nginx', 'www-data', 'S', 1.9, 21.4, 56, 1, 2 * DAY + 7200, 'nginx: worker process', '/usr/sbin/nginx'),
  p(1748, 1, 'postgres', 'postgres', 'S', 12.4, 402, 1240, 12, DAY + 22000, '/usr/lib/postgresql/16/bin/postgres -D /var/lib/postgresql/16/main -c config_file=/etc/postgresql/16/main/postgresql.conf', '/usr/lib/postgresql/16/bin/postgres'),
  p(1801, 1748, 'postgres: checkpointer', 'postgres', 'S', 0.3, 18.2, 1240, 1, DAY + 21990, 'postgres: 16/main: checkpointer', '/usr/lib/postgresql/16/bin/postgres'),
  p(1802, 1748, 'postgres: walwriter', 'postgres', 'S', 0.2, 9.1, 1240, 1, DAY + 21990, 'postgres: 16/main: walwriter', '/usr/lib/postgresql/16/bin/postgres'),
  p(1803, 1748, 'postgres: autovacuum launcher', 'postgres', 'S', 0.1, 7.7, 1240, 1, DAY + 21990, 'postgres: 16/main: autovacuum launcher', '/usr/lib/postgresql/16/bin/postgres'),
  p(18442, 1, 'indexer', 'neo', 'R', 64.0, 1228.8, 3400, 24, 5400, '/home/neo/bin/indexer --watch /srv/data --threads 8', '/home/neo/bin/indexer'),
  p(20416, 388, 'distributed-telemetry-aggregation-worker-shard3', 'neo', 'R', 118.5, 506, 2900, 31, 2700, '/opt/telemetry/bin/distributed-telemetry-aggregation-worker --shard 3 --upstream https://collector.internal:4317', '/opt/telemetry/bin/distributed-telemetry-aggregation-worker'),
  p(20703, 1, 'sync-worker', 'neo', 'S', 0.4, 148, 820, 4, 1800, '/home/neo/.local/bin/sync-worker --interval 30', '/home/neo/.local/bin/sync-worker'),
  p(20711, 20703, 'sync-worker', 'neo', 'Z', 0, 0, 0, 1, 600, null, null),
  p(21050, 820, 'bash', 'neo', 'S', 0, 5.4, 12, 1, 4100, '-bash', '/usr/bin/bash'),
  p(21102, 21050, 'htop', 'neo', 'S', 0.9, 6.1, 14, 1, 3900, 'htop', '/usr/bin/htop'),
  p(22010, 21050, 'python3', 'neo', 'R', null, 31.5, 64, 1, 1, 'python3 scripts/backfill.py --since 2026-12-01', '/usr/bin/python3.12', 'too_soon'),
];

const CORES = [72, 64, 58, 41, 33, 27, 18, 12];
const machine = () => ({
  boot_id: BOOT, hostname: 'node-01', os: 'Ubuntu 24.04.1 LTS', kernel: '6.12.9', arch: 'x86_64', uptime_s: 3 * DAY + 15120,
  cpus: CORES.length, cores: CORES, cpu_percent: CORES.reduce((a, b) => a + b, 0) / CORES.length, load: [2.41, 1.87, 1.52],
  mem_total_kb: 17179869184 / 1024, mem_available_kb: 7408779264 / 1024, swap_total_kb: 2147483648 / 1024, swap_used_kb: 327155712 / 1024,
  disk_total_kb: 549755813888 / 1024, disk_used_kb: 229780725760 / 1024, rx_bytes_s: 1258291, tx_bytes_s: 348160,
  endings: ['terminate', 'force-terminate'],
});

/**
 * Answers the app's requests for a screen whose query is `query` (`?scenario=` as the prototype's launch arguments):
 * first-reading (no CPU or rates yet), loading (the first reading never comes), failed (the first reading, then every
 * later one fails), empty, force-only and released (the node let go of the indexer).
 */
export function processesApi(query = '') {
  const scenario = new URLSearchParams(query).get('scenario');
  const state = { list: processes(), machine: machine(), posts: [], reads: 0, unavailable: false };
  if (scenario === 'empty') state.list = [];
  if (scenario === 'first-reading') {
    for (const proc of state.list) proc.cpu_percent = null;
    Object.assign(state.machine, { cpu_percent: null, cores: null, rx_bytes_s: null, tx_bytes_s: null });
  }
  if (scenario === 'force-only') state.machine.endings = ['force-terminate'];
  if (scenario === 'released') state.list.find(proc => proc.pid === 18442).refusal = 'released';

  const api = async (method, path, body) => {
    if (scenario === 'loading') return new Promise(() => {});
    if (method === 'GET' && (path === 'processes' || path === 'machine')) {
      if (path === 'processes') state.reads++;
      if (state.unavailable || (scenario === 'failed' && state.reads > 1)) {
        return { status: 500, body: { error: 'The node didn’t answer.' } };
      }
      if (path === 'machine') return structuredClone(state.machine);
      return { boot_id: BOOT, scope: { all: true }, processes: structuredClone(state.list) };
    }
    const ending = path.match(/^processes\/([^/]+)\/(terminate|force-terminate)$/);
    if (method === 'POST') {
      state.posts.push({ path, body });
      if (!ending || body?.confirm !== true) return { status: 400, body: { error: 'Missing confirmation' } };
      const proc = state.list.find(row => row.id === ending[1]);
      const code = state.refusal || (proc ? proc.refusal : 'process_gone');
      if (code) return { status: 409, body: { code } };
      const ended = ending[2] === 'force-terminate';
      if (ended) state.list = state.list.filter(row => row !== proc);
      return { ended };
    }
    return undefined;
  };
  return Object.assign(api, { state });
}
