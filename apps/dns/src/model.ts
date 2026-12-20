// The app's rules, apart from the screens: the same as the prototype's (requirements/prototype/Sources/Model.swift), in
// the API's shapes. No DOM.
import type { Board, DnsRecord, Draft, Problem, Server, ServerState, Trouble } from './types.ts';

export const MAX_RECORDS = 500;
export const MAX_UPSTREAMS = 8;

/** A record's key: its name and address, which the node keeps unique. */
export const keyOf = (record: DnsRecord): string => record.name + '|' + record.address;

const trim = (text: string): string => text.trim();

function ipv4(text: string): string | null {
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  return parts.every(part => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255) ? text : null;
}

/** The one spelling of an address, or null: IPv4 with no leading zeros, IPv6 in its shortest form, lower case. */
export function canonicalAddress(input: string): string | null {
  const text = trim(input);
  if (!text || text.length > 45 || !/^[0-9a-fA-F:.]+$/.test(text)) return null;
  if (!text.includes(':')) return ipv4(text);
  const dotted = text.includes('.') ? text.slice(text.lastIndexOf(':') + 1) : null;
  if (dotted !== null && !ipv4(dotted)) return null;
  try {
    return new URL('http://[' + text + ']/').hostname.replace(/^\[|\]$/g, '').toLowerCase();
  } catch {
    return null;
  }
}

/** The stored spelling of a name: lower case, without a trailing dot. */
export const canonicalName = (input: string): string => trim(input).toLowerCase().replace(/\.$/, '');

export function nameProblem(input: string): string | null {
  const text = trim(input);
  if (!text) return null;
  const name = canonicalName(text);
  if (name.includes(':') || canonicalAddress(name)) return 'That’s an address. Put it in Address, and a name here, like nas.home.';
  if (name.length > 253) return 'A name is at most 253 characters.';
  for (const label of name.split('.')) {
    if (label.length > 63) return 'At most 63 characters between dots.';
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) return 'Only letters, digits, hyphens and dots, like nas.home.';
  }
  return null;
}

export function addressProblem(input: string): string | null {
  const text = trim(input);
  if (!text) return null;
  return canonicalAddress(text) ? null : 'Not an IP address. Use one like 192.168.1.10 or fd00::10.';
}

export function portProblem(input: string): string | null {
  const text = trim(input);
  return /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 65535 ? null : 'A number from 1 to 65535.';
}

/** The first upstream entry that is not an address, named; or too many. */
export function upstreamProblem(entries: string[]): string | null {
  const seen = new Set<string>();
  for (const entry of entries.map(trim).filter(Boolean)) {
    const address = canonicalAddress(entry);
    if (!address) return `Not an IP address: ${entry}.`;
    seen.add(address);
  }
  return seen.size > MAX_UPSTREAMS ? `Use at most ${MAX_UPSTREAMS} upstream servers.` : null;
}

/** The entries as stored: each address in its one spelling, repeats collapsed, order kept, blanks dropped. */
export const upstreams = (entries: string[]): string[] =>
  [...new Set(entries.map(canonicalAddress).filter((address): address is string => !!address))];

/** Empty means this machine; otherwise unix://, tcp:// or ssh://, or host:port. */
export function dockerProblem(input: string): string | null {
  const text = trim(input);
  if (!text) return null;
  return /^(unix:\/\/\/\S+|(tcp|ssh):\/\/[A-Za-z0-9._@\-[\]:]+(:\d{1,5})?|[A-Za-z0-9.-]+:\d{1,5})$/.test(text)
    ? null : 'The address is not one Docker can be reached at.';
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Names by label, in natural number order (host2 before host10), then IPv4 before IPv6, then by address. */
export function sorted(records: DnsRecord[]): DnsRecord[] {
  return [...records].sort((a, b) => {
    if (a.name !== b.name) {
      const x = a.name.split('.'), y = b.name.split('.');
      for (let i = 0; i < Math.min(x.length, y.length); i++) {
        const order = collator.compare(x[i], y[i]);
        if (order) return order;
      }
      return x.length - y.length;
    }
    const six = (record: DnsRecord) => record.address.includes(':');
    if (six(a) !== six(b)) return six(a) ? 1 : -1;
    return collator.compare(a.address, b.address);
  });
}

/** The records whose name or address holds the search text, ignoring case (story 014). */
export function matching(records: DnsRecord[], query: string): DnsRecord[] {
  const text = trim(query).toLowerCase();
  return text ? records.filter(record => record.name.includes(text) || record.address.toLowerCase().includes(text)) : records;
}

/** "7 Names, 10 Addresses": what is shown, counted. */
export function countText(records: DnsRecord[]): string {
  const names = new Set(records.map(record => record.name)).size, addresses = records.length;
  return `${names} ${names === 1 ? 'Name' : 'Names'}, ${addresses} ${addresses === 1 ? 'Address' : 'Addresses'}`;
}

/** What the server answers for: the name, and *.name when it answers for everything under it. */
export const answers = (record: DnsRecord): string[] => (record.subdomains ? [record.name, '*.' + record.name] : [record.name]);

/** The row's second line: the address, and the names under it when it answers for them (story 003). */
export const subtitle = (record: DnsRecord): string => (record.subdomains ? `${record.address} · Also *.${record.name}` : record.address);

/** The name's other addresses, for its detail. */
export const others = (records: DnsRecord[], record: DnsRecord): DnsRecord[] =>
  records.filter(item => item.name === record.name && item.address !== record.address);

// ---- The server ----

/** The server's state from what the node reports, and the window's own change under way. */
export function serverState(server: Server, changing: 'on' | 'off' | null = null): ServerState {
  if (!server.supported) return { kind: 'unavailable' };
  if (server.docker_reachable === false) return { kind: 'dockerUnreachable' };
  const busy = changing ?? server.busy;
  if (busy === 'off') return { kind: 'turningOff' };
  if (busy === 'on') return { kind: 'turningOn' };
  if (busy === 'remaking') return { kind: 'remaking' };
  if (!server.enabled) return { kind: 'off' };
  if (server.state === 'running') return server.current === false ? trouble('olderSettings', server) : { kind: 'answering' };
  if (server.state === 'restarting') return trouble('restarting', server);
  return trouble('notRunning', server);
}

const trouble = (kind: Trouble, server: Server): ServerState => ({ kind: 'trouble', trouble: kind, reason: server.problem || null });

/** The status in words: the only way it is shown (story 001). */
export function sentence(state: ServerState, port: number): string {
  switch (state.kind) {
    case 'off': return 'Off';
    case 'turningOn': return 'Turning on…';
    case 'turningOff': return 'Turning off…';
    case 'answering': return `Answering on port ${port}`;
    case 'remaking': return 'Running with older settings, updating…';
    case 'dockerUnreachable': return 'Docker can’t be reached';
    case 'unavailable': return 'Not available on this host';
    case 'trouble': return state.trouble === 'restarting' ? 'Restarting' : state.trouble === 'olderSettings' ? 'Running with older settings' : 'Not running';
  }
}

export const wantedOn = (state: ServerState): boolean => !['off', 'turningOff', 'unavailable'].includes(state.kind);
export const busy = (state: ServerState): boolean => ['turningOn', 'turningOff', 'remaking'].includes(state.kind);
/** The switch can't be used: a change is under way, Docker can't be reached, or no server can run here. */
export const switchDisabled = (state: ServerState): boolean => busy(state) || state.kind === 'dockerUnreachable' || state.kind === 'unavailable';

const TROUBLE: Record<Trouble, { title: string; fallback: string }> = {
  notRunning: { title: 'The Server Isn’t Running', fallback: 'Its container stopped.' },
  olderSettings: { title: 'The Server Is Running With Older Settings', fallback: 'Its container was made before the last change.' },
  restarting: { title: 'The Server Keeps Restarting', fallback: 'Its log says why.' },
};

/** The Docker in use, named: its address, or This Machine. */
export const dockerTitle = (server: Server): string => server.docker?.address || 'This Machine';

/** What the person is told about a server that can't answer (stories 006, 010); null while there is nothing to fix. */
export function problemOf(state: ServerState, server: Server): Problem | null {
  if (state.kind === 'trouble') {
    const { title, fallback } = TROUBLE[state.trouble];
    return { title, reason: state.reason ?? fallback, note: null, choosesDocker: false };
  }
  if (state.kind === 'dockerUnreachable') {
    return { title: 'Docker Can’t Be Reached', reason: `${dockerTitle(server)} didn’t answer.`,
      note: 'Your names and settings are kept. The server runs again once Docker answers.', choosesDocker: true };
  }
  return null;
}

export const upstreamList = (board: Board): string[] =>
  board.upstream ?? board.settings.upstream.split(/[,\s]+/).filter(Boolean);

// ---- New Name ----

export const blankDraft = (): Draft => ({ name: '', address: '', subdomains: false, touched: [], refusal: null });

export const draftIsEmpty = (draft: Draft): boolean => !trim(draft.name) && !trim(draft.address) && !draft.subdomains;

/** The one sentence under the fields: a refusal, or the problem of a field the person has left (never while typing). */
export const draftProblem = (draft: Draft): string | null =>
  draft.refusal ?? (draft.touched.includes('name') ? nameProblem(draft.name) : null)
    ?? (draft.touched.includes('address') ? addressProblem(draft.address) : null);

export const canAdd = (draft: Draft): boolean =>
  !!trim(draft.name) && !!trim(draft.address) && !nameProblem(draft.name) && !addressProblem(draft.address) && !draft.refusal && !draft.adding;

/** The example in the switch's footer: the name typed, once it is a name. */
export function example(draft: Draft): string {
  const name = canonicalName(draft.name);
  return !name || nameProblem(name) ? 'nas.home' : name;
}
