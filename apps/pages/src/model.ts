// Pages' rules, with no DOM: the checks a site's values pass, what a site's row and the server's status say. Ported
// from the prototype's model (requirements/prototype/Sources/Model.swift), which `-selftest` checks against the stories.
import type { FieldId, Input, Issue, PlaceId, Server, Site, SiteFields } from './types.ts';

export const LIMITS = { sites: 100, hostnames: 20, name: 80, folder: 1024, hostname: 253, label: 63 };

export const byName = (a: Site, b: Site): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'accent' }) || a.id - b.id;

export const PORT_MESSAGE = 'The port is a number from 1 to 65535, like 8081.';

/** "" is no port (0). Anything else must be a whole number from 1 to 65535; null when it isn't. */
export function parsePort(raw: string): number | null {
  const text = raw.trim();
  if (!text) return 0;
  if (!/^[0-9]+$/.test(text)) return null;
  const port = Number(text);
  return port >= 1 && port <= 65535 ? port : null;
}

/** Lowercased, trailing dot dropped, de-duplicated, sorted. Letters, digits, hyphens and dots only. */
export function normalizeHostnames(raw: string): { list: string[]; error: string | null } {
  const out = new Set<string>();
  for (const part of raw.split(/[\s,]+/).filter(Boolean)) {
    const host = part.toLowerCase().replace(/\.$/, '');
    const labels = host.split('.');
    const okChars = /^[a-z0-9.-]*$/.test(host);
    const okLabels = !!host && !labels.some(label => !label || label.length > LIMITS.label || label.startsWith('-') || label.endsWith('-'));
    if (okChars && host.length > LIMITS.hostname) return { list: [], error: `A hostname can be ${LIMITS.hostname} characters at most.` };
    if (okChars && labels.some(label => label.length > LIMITS.label)) return { list: [], error: `Each part of a hostname can be ${LIMITS.label} characters at most.` };
    if (!okChars || !okLabels) return { list: [], error: `“${part}” is not a hostname. Use letters, digits, hyphens and dots, like blog.home.` };
    out.add(host);
  }
  if (out.size > LIMITS.hostnames) return { list: [], error: `Use ${LIMITS.hostnames} hostnames or fewer.` };
  return { list: [...out].sort(), error: null };
}

/** A full path, trailing slashes trimmed; the root of the disk (also when it resolves there) is refused. */
export function normalizeFolder(raw: string): { path: string; error: string | null } {
  const text = raw.trim();
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(text)) return { path: text, error: 'The folder has a character that can’t be in a path.' };
  if (!text.startsWith('/')) return { path: text, error: 'Use the full path of a folder, like /Users/me/Sites/blog.' };
  if (text.length > LIMITS.folder) return { path: text, error: `Use ${LIMITS.folder} characters or fewer for the folder.` };
  const parts: string[] = [];
  for (const step of text.split('/').filter(Boolean)) {
    if (step === '.') continue;
    if (step === '..') { parts.pop(); continue; }
    parts.push(step);
  }
  const path = '/' + parts.join('/');
  return { path, error: path === '/' ? 'Choose a folder, not the root of the disk.' : null };
}

/**
 * The checks that need only the typed values and the other sites: the first problem, with the value it is about, and
 * the cleaned values once they are complete. Something not given yet is not an error: it only keeps Add unavailable.
 */
export function check(input: Input, editing: number | null, sites: Site[], sharedPort: number): { issue: Issue | null; cleaned: SiteFields | null } {
  const refuse = (field: FieldId, message: string) => ({ issue: { field, message }, cleaned: null });
  const name = input.name.trim();
  if (name.length > LIMITS.name) return refuse('name', `Use ${LIMITS.name} characters or fewer for the name.`);
  let folder = '';
  if (input.folder.trim()) {
    const normal = normalizeFolder(input.folder);
    if (normal.error) return refuse('folder', normal.error);
    folder = normal.path;
  }
  const port = parsePort(input.port);
  if (port === null) return refuse('port', PORT_MESSAGE);
  const hosts = normalizeHostnames(input.hostnames);
  if (hosts.error) return refuse('hostnames', hosts.error);
  const others = sites.filter(site => site.id !== editing);
  if (port) {
    if (port === sharedPort) return refuse('port', `Port ${port} is the port for hostnames. Choose another.`);
    const taken = others.find(site => site.port === port);
    if (taken) return refuse('port', `Port ${port} is the own port of ${taken.name}.`);
  }
  for (const host of hosts.list) {
    const taken = others.find(site => site.hostnames.includes(host));
    if (taken) return refuse('hostnames', `${host} belongs to ${taken.name} already.`);
  }
  if (editing === null && sites.length >= LIMITS.sites) return refuse('name', `There can be ${LIMITS.sites} sites at most.`);
  const complete = !!name && !!folder && (!!port || hosts.list.length > 0);
  return { issue: null, cleaned: complete ? { name, folder, port, hostnames: hosts.list } : null };
}

/** What the form shows for a site. */
export const inputOf = (site?: Site): Input => site
  ? { name: site.name, folder: site.folder, port: site.port ? String(site.port) : '', hostnames: site.hostnames.join(', ') }
  : { name: '', folder: '', port: '', hostnames: '' };
export const sameInput = (a: Input, b: Input): boolean =>
  a.name === b.name && a.folder === b.folder && a.port === b.port && a.hostnames === b.hostnames;

/** "host:port" for the site's own port, then each hostname on the port for hostnames (left out when it is 80). */
export const addresses = (site: Site, server: Server): string[] => [
  ...(site.port ? [`${server.host}:${site.port}`] : []),
  ...site.hostnames.map(host => (server.sharedPort === 80 ? host : `${host}:${server.sharedPort}`)),
];

/** The places: the sites by state, then the server's own pages. */
export const PLACES: { id: PlaceId; title: string; symbol: string }[] = [
  { id: 'all', title: 'All Sites', symbol: 'globe' },
  { id: 'on', title: 'On', symbol: 'checkmark.circle' },
  { id: 'off', title: 'Off', symbol: 'circle' },
  { id: 'missing', title: 'Missing Folder', symbol: 'exclamationmark.triangle' },
  { id: 'log', title: 'Log', symbol: 'doc.text' },
  { id: 'settings', title: 'Settings', symbol: 'gearshape' },
];
export const placeById = (id: PlaceId) => PLACES.find(place => place.id === id)!;
export const isFilter = (id: PlaceId): boolean => id !== 'log' && id !== 'settings';

export const inPlace = (site: Site, place: PlaceId): boolean =>
  place === 'on' ? site.enabled : place === 'off' ? !site.enabled : place === 'missing' ? site.enabled && !!site.problem : true;

export const matches = (site: Site, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  return !needle || site.name.toLowerCase().includes(needle) || site.folder.toLowerCase().includes(needle)
    || site.hostnames.some(host => host.includes(needle));
};

/** The sites the server would serve: on, with their folder. */
export const servable = (sites: Site[]): Site[] => sites.filter(site => site.enabled && !site.problem);

/** Docker isn't answering: nothing can be read from it or changed on it. */
export const dockerDown = (server: Server): boolean => !server.dockerAnswering;

export type SiteState = 'off' | 'missing' | 'applying' | 'served';
export function stateOf(site: Site, server: Server): SiteState {
  if (!site.enabled) return 'off';
  if (site.problem) return 'missing';
  return server.state === 'running' && server.current && !server.rebuilding && !dockerDown(server) ? 'served' : 'applying';
}

/** A site's line in the list: its addresses when served, otherwise why not; while it changes, which way. */
export function lineOf(site: Site, server: Server, changing: number | null): string {
  if (changing === site.id) return site.enabled ? 'Turning On…' : 'Turning Off…';
  switch (stateOf(site, server)) {
    case 'off': return 'Off';
    case 'missing': return site.problem!;
    case 'applying': return 'Not served yet';
    case 'served': return addresses(site, server).join(' · ');
  }
}

/** What a site's page says under its switch. */
export function footerOf(site: Site, server: Server, changing: number | null): { text: string; warning: boolean } {
  if (changing === site.id) return { text: `${site.enabled ? 'Turning on' : 'Turning off'} ${site.name}…`, warning: false };
  switch (stateOf(site, server)) {
    case 'off': return { text: 'The site is off. Its addresses work once it’s on.', warning: false };
    case 'missing': return { text: `${site.problem} ${site.name} isn’t served until its folder is back.`, warning: true };
    case 'applying': return { text: 'The server is being updated. The site is served once it’s running.', warning: false };
    case 'served': return { text: 'Served to everyone on your network.', warning: false };
  }
}

/** Settings' white-on-colour tile for a site: blue when served or about to be, grey when off, orange when its folder is missing. */
export function tileOf(site: Site, server: Server): { symbol: string; color: string } {
  const state = stateOf(site, server);
  if (state === 'missing') return { symbol: 'exclamationmark.triangle.fill', color: 'systemOrange' };
  return { symbol: 'globe', color: state === 'off' ? 'systemGray' : 'systemBlue' };
}

/** The other machine's address as a person reads it: without tcp:// or ssh://. */
export const bareAddress = (address: string): string => address.replace(/^(tcp|ssh):\/\//, '');
export const dockerLabel = (server: Server): string => (server.docker ? 'Docker at ' + bareAddress(server.docker) : 'Docker on this machine');
export const dockerValue = (server: Server): string => (server.docker ? bareAddress(server.docker) : 'This Machine');

export type Tone = 'idle' | 'good' | 'working' | 'warning' | 'bad';

/** How the server is doing, in words, with a tone that never stands alone (story 001). */
export function statusOf(server: Server, sites: Site[]): { label: string; tone: Tone } {
  const served = servable(sites);
  if (server.rebuilding) return { label: served.length ? 'Restarting' : 'Turning Off', tone: 'working' };
  if (dockerDown(server)) return { label: 'Docker Isn’t Answering', tone: 'bad' };
  if (!served.length) {
    if (!sites.length) return { label: 'No Sites Yet', tone: 'idle' };
    if (!sites.some(site => site.enabled)) return { label: 'Every Site Is Off', tone: 'idle' };
    return { label: 'Nothing to Serve', tone: 'warning' };
  }
  if (server.state === 'running' && server.current) return { label: `Serving ${served.length} Site${served.length === 1 ? '' : 's'}`, tone: 'good' };
  if (server.state === 'running') return { label: 'Running with Older Settings', tone: 'warning' };
  if (server.state === 'restarting') return { label: 'Keeps Restarting', tone: 'warning' };
  return { label: 'Not Running', tone: 'bad' };
}

/** A warning only when sites should be served and the server isn't serving them as configured (story 009). */
export function problemOf(server: Server, sites: Site[]): { title: string; detail: string; bad: boolean } | null {
  if (dockerDown(server)) return { title: 'Docker isn’t answering', detail: 'Your sites are kept, and changes wait until it answers. Try again, or choose another Docker in Settings.', bad: true };
  if (server.rebuilding || !servable(sites).length) return null;
  const because = server.problem;
  switch (server.state) {
    case 'running': return server.current ? null : { title: 'The server is running with older settings', detail: because ?? 'A change hasn’t reached it yet.', bad: false };
    case 'restarting': return { title: 'The server keeps restarting', detail: because ?? 'Its container stops as soon as it starts.', bad: false };
    case 'stopped': return { title: 'The server is not running', detail: because ?? 'Its container stopped: exited (137).', bad: true };
    case 'absent': return { title: 'The server is not running', detail: because ?? 'Its container is gone.', bad: true };
  }
}

/** The port for hostnames as typed on its page: why it can't be saved, or null. */
export function portError(draft: string, sites: Site[]): string | null {
  const text = draft.trim();
  const port = parsePort(text);
  if (!port) return text ? PORT_MESSAGE : null;
  const taken = sites.find(site => site.port === port);
  return taken ? `Port ${port} is the own port of ${taken.name}.` : null;
}

/** Another machine's Docker as typed: why it isn't an address yet, or null. */
export function dockerAddressError(draft: string): string | null {
  const text = draft.trim();
  if (!text) return null;
  return /^(tcp|ssh):\/\/[A-Za-z0-9.-]+(:[0-9]{1,5})?$/.test(text) ? null : 'Use an address like tcp://192.168.1.20:2375.';
}
