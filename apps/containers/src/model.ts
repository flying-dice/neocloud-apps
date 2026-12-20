// The app's rules, as plain functions (no state, no DOM): states and their pictures, names and counts, the checks the
// forms make (story 011), copies' names (story 009), a stack's start order (story 006). The prototype's Model.swift.
import type { Capability, ContainerDetail, ContainerDraft, ContainerRow, ImageRow, MountRow, PlaceId, PortRow, Recipe, RunState } from './types.ts';

// ---- States (story 001): five shapes as well as five colours ----

export function runState(state: string): RunState {
  if (state === 'running' || state === 'restarting' || state === 'paused' || state === 'created') return state;
  return 'stopped';
}
/** Whether Docker counts it as up: a restarting container can be stopped (story 005). */
export const isUp = (state: RunState): boolean => state === 'running' || state === 'restarting';

export const STATE_TITLE: Record<RunState, string> = { running: 'Running', restarting: 'Restarting', paused: 'Paused', stopped: 'Stopped', created: 'Created' };
export const STATE_SYMBOL: Record<RunState, string> = { running: 'play.fill', restarting: 'arrow.clockwise', paused: 'pause.fill', stopped: 'square.fill', created: 'circle' };
/** Fixed colours, the same in light and dark, each at least 3:1 under the white symbol and on its ground (measured). */
export const STATE_TINT: Record<RunState, string> = { running: '#248A3D', restarting: '#C93400', paused: '#5856D6', stopped: '#636366', created: '#8E8E93' };

/** The resources' tiles: images, volumes, networks, recipes, and a dangling image. */
export const TILE = { images: '#0071E3', volumes: '#8E6A3C', networks: '#0E7C86', recipes: '#8944AB', dangling: '#636366' };

// ---- Places (decision 002) ----

/** The prototype's symbols; Images' `opticaldisc` isn't in the kit's bundled set yet, so the app draws it (symbols.ts). */
export const PLACE_SYMBOL = { all: 'square.grid.2x2', stack: 'square.stack.3d.up', images: 'opticaldisc', volumes: 'archivebox', networks: 'globe', recipes: 'hammer' };
export const placeTitle = (place: PlaceId): string => place.startsWith('stack:') ? place.slice(6)
  : ({ all: 'All Containers', images: 'Images', volumes: 'Volumes', networks: 'Networks', recipes: 'Recipes' } as Record<string, string>)[place];
export const placeSymbol = (place: PlaceId): string => place.startsWith('stack:') ? PLACE_SYMBOL.stack : (PLACE_SYMBOL as Record<string, string>)[place];
export const isStack = (place: PlaceId): place is `stack:${string}` => place.startsWith('stack:');
export const holdsContainers = (place: PlaceId): boolean => place === 'all' || isStack(place);
/** The place's primary action, top right (STYLE-GUIDE rules 4 and 20). A stack has none (decision 002). */
export const ADD_TITLE: Record<string, string> = { all: 'New Container', images: 'Pull Image', volumes: 'New Volume', networks: 'New Network', recipes: 'New Recipe' };

// ---- What the node's Docker shares (story 025, decision 010) ----

/** Each capability, by the backend's operations that make it (GET workspace/docker's `operations`). */
const NEEDS: Record<Capability, string[]> = {
  control: ['start', 'stop', 'restart'], logs: ['logs'], change: ['create'],
  images: ['images'], volumes: ['volumes'], networks: ['networks'], build: ['build'],
};
export const allows = (operations: string[], capability: Capability): boolean => NEEDS[capability].every(op => operations.includes(op));
const PHRASE: Record<Capability, string> = { control: 'starting and stopping', logs: 'logs', change: 'changes', images: 'images', volumes: 'volumes', networks: 'networks', build: 'building' };
/** "This node’s Docker doesn’t share … with Containers.", of the capabilities not shared; null when all are. */
export function notShared(operations: string[], capabilities: Capability[]): string | null {
  const missing = capabilities.filter(capability => !allows(operations, capability)).map(capability => PHRASE[capability]);
  if (!missing.length) return null;
  const list = missing.length === 1 ? missing[0] : missing.slice(0, -1).join(', ') + ' or ' + missing.at(-1);
  return `This node’s Docker doesn’t share ${list} with Containers.`;
}
export const ALL_CAPABILITIES: Capability[] = ['control', 'logs', 'change', 'images', 'volumes', 'networks', 'build'];

// ---- Names, counts, sizes ----

/** Natural name order, ignoring case (story 001): web-2 before web-10. */
export const byName = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
export const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;
export const megabytes = (bytes: number): string => { const mb = Math.round(bytes / 1e6); return mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : mb + ' MB'; };
export const uses = (n: number): string => (n === 0 ? 'Unused' : count(n, 'container'));
export const stackOf = (row: ContainerRow): string | null => row.labels?.['com.docker.compose.project'] ?? null;
export const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** `8080→80/tcp`, or `80/tcp` when it isn't published (story 004). */
export function portText(port: PortRow): string {
  const proto = port.type ?? 'tcp';
  if (!port.public_port) return `${port.private_port}/${proto}`;
  const address = port.ip && port.ip !== '0.0.0.0' && port.ip !== '::' ? port.ip + ':' : '';
  return `${address}${port.public_port}→${port.private_port}/${proto}`;
}
/** A container's ports, each once (Docker lists a published one for IPv4 and IPv6). */
export function ports(row: ContainerRow): PortRow[] {
  const seen = new Set<string>();
  return (row.ports ?? []).filter(port => { const key = portText({ ...port, ip: null }); if (seen.has(key)) return false; seen.add(key); return true; });
}
export const words = (value: string[] | string | null | undefined): string => (Array.isArray(value) ? value.join(' ') : value ?? '');
export const mountsOf = (detail: ContainerDetail): MountRow[] => (Array.isArray(detail.mounts) ? detail.mounts : []);

export function restartText(policy: string | null | undefined, retries?: number | null): string {
  switch (policy) {
    case 'always': return 'Always';
    case 'unless-stopped': return 'Unless stopped';
    case 'on-failure': return retries ? `On failure, up to ${retries} times` : 'On failure';
    default: return 'Never';
  }
}

export function recipeSummary(recipe: Recipe): string {
  if (recipe.building) return 'Building…';
  if (recipe.cancelled) return 'Build cancelled';
  if (!recipe.last) return 'Not built yet';
  return recipe.last.result === 'succeeded' ? `Built ${recipe.last.when}` : `Build failed ${recipe.last.when.toLowerCase()}`;
}

export const imageTitle = (image: ImageRow): string => image.name ?? 'Dangling image';
export const isDangling = (image: ImageRow): boolean => !image.name && !image.containers.length;

// ---- Checks (stories 011, 012, 016, 018) ----

/** A container, volume or network name: a letter or digit first, then letters, digits, ".", "_" and "-"; 2 or more. */
export const validName = (name: string): boolean => /^[A-Za-z0-9][A-Za-z0-9_.-]+$/.test(name);
export const NAME_RULE = 'A name starts with a letter or digit, uses only letters, digits, “.”, “_” and “-”, and has at least 2 characters.';
/** An image reference: lowercase path components, an optional registry and tag; at most 512 characters. */
export const validReference = (reference: string): boolean => !!reference && reference.length <= 512
  && /^([A-Za-z0-9.-]+(:[0-9]+)?\/)?[a-z0-9]+([._-][a-z0-9]+)*(\/[a-z0-9]+([._-][a-z0-9]+)*)*(:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127})?(@sha256:[a-f0-9]{64})?$/.test(reference);
export const referenceRule = (reference: string, noun = 'an image reference'): string =>
  `“${reference}” isn’t ${noun}: lowercase letters, digits, “.”, “_”, “-” and “/”, then an optional “:tag”.`;
export const validPort = (text: string): boolean => /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 65535;
/** The Docker address (story 018): empty for this node's, else unix://, tcp:// or ssh://. */
export const validAddress = (text: string): boolean => !text || ['unix:///', 'tcp://', 'ssh://'].some(prefix => text.startsWith(prefix) && text.length > prefix.length);
export const ADDRESS_RULE = 'The address is not one Docker can be reached at.';

export function ipv4(text: string): number | null {
  const parts = text.split('.');
  if (parts.length !== 4 || !parts.every(part => /^\d+$/.test(part) && Number(part) < 256)) return null;
  return parts.reduce((value, part) => value * 256 + Number(part), 0);
}
export function validSubnet(text: string): boolean {
  const [address, bits, ...rest] = text.split('/');
  return !rest.length && bits !== undefined && /^\d+$/.test(bits) && Number(bits) <= 32 && ipv4(address) !== null;
}
export function gatewayInside(gateway: string, subnet: string): boolean {
  if (!validSubnet(subnet)) return false;
  const [address, bits] = subnet.split('/');
  const net = ipv4(address), gw = ipv4(gateway);
  if (net === null || gw === null) return false;
  const size = 2 ** (32 - Number(bits));
  return Math.floor(net / size) === Math.floor(gw / size);
}

/** A free name for a copy: web-copy, then web-copy-2, web-copy-3 (story 009). */
export function copyName(name: string, taken: string[]): string {
  const base = name + '-copy';
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** Each problem with the container form, by the field at fault (story 011): "name", "port.<i>.host"… */
export function formProblems(draft: ContainerDraft, taken: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (draft.image && !validReference(draft.image)) out.image = referenceRule(draft.image);
  if (draft.name) {
    if (!validName(draft.name)) out.name = NAME_RULE;
    else if (taken.includes(draft.name)) out.name = `“${draft.name}” is already a container’s name.`;
  }
  const filled = draft.ports.map((port, index) => ({ port, index })).filter(({ port }) => port.host || port.container || port.address);
  filled.forEach(({ port, index }, n) => {
    const at = `Port ${n + 1} of ${filled.length}: `;
    if (!validPort(port.container)) out[`port.${index}.container`] = at + 'the container port is a number from 1 to 65535.';
    else if (port.host && !validPort(port.host)) out[`port.${index}.host`] = at + 'the host port is a number from 1 to 65535, or empty.';
  });
  const seen = new Set<string>();
  for (const [n, { port, index }] of filled.entries()) {
    if (!port.host) continue;
    const key = port.host + '/' + port.proto;
    if (seen.has(key)) {
      if (!out[`port.${index}.host`]) out[`port.${index}.host`] = `Port ${n + 1} of ${filled.length}: host port ${key} is already used by another port.`;
      break;
    }
    seen.add(key);
  }
  if (draft.workdir && !draft.workdir.startsWith('/')) out.workdir = 'The working folder is a whole path, starting with “/”.';
  if (draft.restart === 'on-failure' && draft.retries && !/^\d+$/.test(draft.retries)) out.retries = 'Retries is a whole number, or empty.';
  return out;
}

/** The form's values for a container (blank for a new one). */
export function draftOf(detail: ContainerDetail | null, start: boolean): ContainerDraft {
  const env = detail?.env ?? [];
  const pair = (entry: string) => { const cut = entry.indexOf('='); return cut < 0 ? { name: entry, value: '' } : { name: entry.slice(0, cut), value: entry.slice(cut + 1) }; };
  return {
    image: detail?.image ?? '', name: detail?.name ?? '', command: words(detail?.command), entrypoint: words(detail?.entrypoint),
    variables: env.map(pair),
    ports: detail ? ports(detail).map(port => ({ address: port.ip && port.ip !== '0.0.0.0' && port.ip !== '::' ? port.ip : '', host: port.public_port ? String(port.public_port) : '',
      container: String(port.private_port), proto: port.type === 'udp' ? 'udp' : 'tcp' })) : [],
    mounts: detail ? mountsOf(detail).map(mount => ({ volume: mount.type === 'volume', source: mount.source, target: mount.target, readOnly: !!mount.read_only })) : [],
    labels: Object.entries(detail?.labels ?? {}).map(([name, value]) => ({ name, value })),
    publishAll: false, network: detail?.networks?.[0] ?? 'bridge', restart: detail?.restart_policy || 'no',
    retries: detail?.restart_retries ? String(detail.restart_retries) : '',
    workdir: detail?.working_dir ?? '', user: detail?.user ?? '', hostname: detail?.hostname ?? '', start,
  };
}

/** A copy (story 009): a free name, no host ports, not started, and not part of a stack. */
export function copyDraft(draft: ContainerDraft, taken: string[]): ContainerDraft {
  return { ...structuredClone(draft), name: copyName(draft.name, taken), start: false,
    ports: draft.ports.map(port => ({ ...port, host: '', address: '' })),
    labels: draft.labels.filter(label => !label.name.startsWith('com.docker.compose.')) };
}

/** The form as the backend's create request (app/docker.luau `Docker.body`). */
export function createRequest(draft: ContainerDraft): Record<string, unknown> {
  const split = (text: string) => text.trim() ? text.trim().split(/\s+/) : undefined;
  return {
    image: draft.image.trim(), name: draft.name.trim() || undefined, command: split(draft.command), entrypoint: split(draft.entrypoint),
    env: draft.variables.filter(pair => pair.name).map(pair => `${pair.name}=${pair.value}`),
    ports: draft.ports.filter(port => validPort(port.container)).map(port => ({ container_port: Number(port.container),
      host_port: port.host ? Number(port.host) : undefined, protocol: port.proto, host_ip: port.address || undefined })),
    mounts: draft.mounts.filter(mount => mount.source && mount.target).map(mount => ({ type: mount.volume ? 'volume' : 'bind', source: mount.source,
      target: mount.target, read_only: mount.readOnly })),
    labels: Object.fromEntries(draft.labels.filter(pair => pair.name).map(pair => [pair.name, pair.value])),
    network: draft.network, publish_all: draft.publishAll,
    restart_policy: { name: draft.restart === 'no' ? '' : draft.restart, maximum_retry_count: draft.retries ? Number(draft.retries) : undefined },
    working_dir: draft.workdir, user: draft.user, hostname: draft.hostname, start: draft.start,
  };
}
