// Uploads staged apps to a NeoC2 NeoCloud server and checks that they are live (docs/neocloud-api.md in NeoC2).
//
// The host has no namespaces: an app deployed under its name replaces the live one. So dev and main are separate servers,
// and an upload starts only once the settings show that they are.

import { APPS, NEEDS, TARGETS } from './neoc2-stage.mjs';

// Changes wait for each other, and an app starts in one VM for each core, so an answer can take minutes.
const LONGEST_CHANGE = 10 * 60_000;
const LONGEST_READ = 30_000;

const settingsOf = target => ({ origin: `NEOC2_${target.toUpperCase()}_ORIGIN`, token: `NEOC2_${target.toUpperCase()}_TOKEN` });

const isLoopback = host => host === 'localhost' || host === '[::1]' || /^127(\.\d+){3}$/.test(host);

/** The origin that a setting names, or nothing if it isn't set. The value is never in a message: it could hold a password. */
function originOf(name, env) {
  if (!env[name]) return undefined;
  let url;
  try { url = new URL(env[name]); } catch { throw new Error(`${name} must be an origin, such as https://cloud.example.net.`); }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${name} must be only an origin, without a user, a path or a query.`);
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback(url.hostname))) {
    throw new Error(`${name} must use https, or http on this computer only.`);
  }
  return url.origin;
}

/** The same for every way to write one server: this computer has several names, and a host can end with a dot. */
function serverOf(origin) {
  const url = new URL(origin);
  const host = isLoopback(url.hostname) ? 'loopback' : url.hostname.replace(/\.$/, '');
  return `${host}:${url.port || (url.protocol === 'https:' ? 443 : 80)}`;
}

/**
 * Where a deploy goes and its token, or an error if dev and main could be mixed up. A dev deploy needs both origins, because
 * only that shows that it doesn't replace main. A job needs just its own token, and two that are there must differ.
 */
export function deployTarget(target, env) {
  if (!TARGETS.includes(target)) throw new Error('The target must be dev or main.');
  const own = settingsOf(target);
  const other = settingsOf(target === 'dev' ? 'main' : 'dev');
  const origin = originOf(own.origin, env);
  const otherOrigin = originOf(other.origin, env);
  if (!origin) throw new Error(`Set ${own.origin} to the ${target} server. Nothing else stands in for it.`);
  if (target === 'dev' && !otherOrigin) throw new Error(`Set ${other.origin} too, so that a dev deploy can be checked not to go there.`);
  if (otherOrigin && serverOf(origin) === serverOf(otherOrigin)) {
    throw new Error(`${own.origin} and ${other.origin} name the same server. Each target needs its own, with its own database.`);
  }
  const token = env[own.token];
  if (!token) throw new Error(`Set ${own.token} to the token of the ${target} server.`);
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Error(`${own.token} has a space, or a character that no token has.`);
  if (token === env[other.token]) throw new Error(`${own.token} and ${other.token} are the same. Each server needs its own token.`);
  return { target, origin, token };
}

/** The requests to one server. Only those under /api/ carry the token, and a redirect is an error, never followed. */
export function connect({ origin, token }, fetcher = fetch) {
  // A server could repeat the token in an answer.
  const clean = text => String(text).replaceAll(token, '[token]').slice(0, 500);

  async function send(path, { body, longest = LONGEST_READ } = {}) {
    const headers = path.startsWith('/api/') ? { Authorization: `Bearer ${token}` } : {};
    if (body) headers['Content-Type'] = 'application/gzip';
    const response = await fetcher(origin + path, {
      method: body ? 'POST' : 'GET', headers, body, redirect: 'manual', signal: AbortSignal.timeout(longest),
      timeout: false, // Bun's own limit is shorter than LONGEST_CHANGE
    });
    let text = '';
    let broken;
    // The status of an answer that breaks off still counts, above all a 201.
    try { text = await response.text(); } catch (error) { broken = clean(error.message); }
    let json;
    try { json = JSON.parse(text); } catch { /* a proxy can answer too, and not in JSON */ }
    return { status: response.status, type: response.headers.get('content-type') ?? '', text, json, broken };
  }

  /** A GET that has to answer 200. */
  async function read(path, longest) {
    let answer;
    try { answer = await send(path, { longest }); } catch (error) { throw new Error(`GET ${path} failed: ${clean(error.message)}`); }
    if (answer.status !== 200) throw new Error(`GET ${path} answered ${answer.status}: ${clean(answer.json?.error ?? answer.text)}`);
    if (answer.broken) throw new Error(`GET ${path} failed: ${answer.broken}`);
    return answer;
  }

  async function liveVersion(id) {
    const { json } = await read(`/api/apps/${id}/deployments`, LONGEST_CHANGE);
    return Array.isArray(json?.deployments) ? json.deployments.find(version => version?.live === true)?.version : undefined;
  }

  return { clean, send, read, liveVersion };
}

/** The server answers as NeoC2 does and takes the token. The NeoCloud before it answers with an object of revisions. */
export async function checkServer(server) {
  const { json } = await server.read('/api/apps');
  if (!Array.isArray(json?.apps)) throw new Error('This is no NeoC2 NeoCloud server: GET /api/apps gave no list of apps.');
}

async function health(server, id) {
  const { json } = await server.read(`/apps/${id}/api/health`);
  if (json?.status !== 'ok') throw new Error(`/apps/${id}/api/health does not say that it is ok`);
}

/** The apps that the given ones need are in the same deploy, which has them first, or already answer on the server. */
export async function checkNeeds(folders, server) {
  for (const folder of folders) {
    for (const needed of NEEDS.get(folder) ?? []) {
      if (folders.includes(needed)) continue;
      try {
        await health(server, APPS.get(needed));
      } catch (error) {
        throw new Error(`${folder} needs ${needed}, which does not answer: ${error.message}. Deploy ${needed} before it or in the same command. Nothing was sent.`);
      }
    }
  }
}

/**
 * Sends an app once, and never again. Its `outcome` is `accepted` with the new `version`, or `refused` or `unknown` with the
 * `problem`. With `unknown`, `live` is what the server says after it.
 */
async function upload(server, { id, archive }) {
  let answer;
  let problem;
  try {
    answer = await server.send(`/api/apps/${id}/deployments`, { body: archive, longest: LONGEST_CHANGE });
  } catch (error) {
    problem = server.clean(error.message);
  }
  if (answer?.status === 201) {
    const { name, version } = answer.json ?? {};
    if (name === id && Number.isSafeInteger(version) && version > 0) return { outcome: 'accepted', version };
    problem = `the server answered 201, but ${answer.broken ? `its answer broke off (${answer.broken})` : 'names no new version of this app'}`;
  } else if (answer) {
    problem = `the server answered ${answer.status}: ${server.clean(answer.json?.error ?? answer.text)}`;
    if (answer.status >= 300 && answer.status < 400) problem = `the server answered ${answer.status}, a redirect, which is never followed`;
    // Refusals change nothing. A success that isn't 201 or a 5xx says too little, also a 503: the server itself has no room
    // then, but a proxy can say the same after it has passed the upload on, and nothing tells the two apart.
    if (answer.status >= 300 && answer.status < 500) return { outcome: 'refused', problem };
  }
  // The server ends a change that has arrived, so this one may be live. A second upload could undo another person's.
  let live;
  try { live = await server.liveVersion(id) ?? 'none'; } catch (error) { live = `not known (${error.message})`; }
  return { outcome: 'unknown', problem, live };
}

/**
 * The launcher lists the app. An app starts, and is live, also if it couldn't publish its entry: it only prints that. The
 * host shows an entry as soon as its version is live, so nothing has to be waited for here.
 */
async function verifyEntry(server, id) {
  const refuse = problem => {
    throw new Error(`it is live, but not registered with the launcher: ${problem}. If desktop was not live before it, deploy desktop and then this app again`);
  };
  let entries;
  try { entries = (await server.read('/apps/apps/api/apps')).json; } catch (error) { refuse(error.message); }
  if (!Array.isArray(entries)) refuse('the launcher gives no list of apps');
  const entry = entries.find(item => item?.key === id);
  if (!entry) refuse(`the launcher has no entry ${id}`);
  const url = `/apps/${id}/`;
  if (entry.value?.url !== url) refuse(`its entry has the url ${server.clean(JSON.stringify(entry.value?.url))}, not "${url}"`);
}

async function verify(server, { id, publishes }, version) {
  const live = await server.liveVersion(id);
  if (live !== version) throw new Error(`the live version is ${live ?? 'none'}`);
  const page = await server.read(`/apps/${id}/index.html`);
  if (!page.type.startsWith('text/html') || !page.text) throw new Error('its index.html is no page');
  if (id === 'apps') {
    // The launcher has no health route. Its list needs its handler and the registry.
    const { json } = await server.read('/apps/apps/api/apps');
    if (!Array.isArray(json)) throw new Error('the launcher gives no list of apps');
    return;
  }
  // Before the first request to its handler, because an app has to publish its entry when it starts. The demos have none.
  if (publishes) await verifyEntry(server, id);
  await health(server, id);
}

/** What happened to each app of a deploy, one line for each kind. */
export function summaryOf({ accepted, verified, unknown, refused, unattempted }) {
  const versions = apps => apps.map(({ id, version }) => `${id} version ${version}`);
  return [
    ['Accepted by the server', versions(accepted)],
    ['Verified', versions(verified)],
    ['Not known', unknown.map(({ id, live }) => `${id} (the live version now: ${live})`)],
    ['Refused', refused],
    ['Not attempted', unattempted],
  ].map(([name, apps]) => `${name}: ${apps.join(', ') || 'none'}`).join('\n');
}

/**
 * Deploys staged apps one after the other, and stops at the first that fails. Returns what happened to each app. An error has
 * the same in `report`, and in its message.
 */
export async function deploy(staged, server, log = console.log) {
  const report = { accepted: [], verified: [], unknown: [], refused: [], unattempted: staged.map(({ id }) => id) };
  const stop = message => { throw Object.assign(new Error(`${message}\n${summaryOf(report)}`), { report }); };
  for (const app of staged) {
    const { id } = app;
    report.unattempted.shift();
    const { outcome, version, problem, live } = await upload(server, app);
    if (outcome === 'refused') {
      report.refused.push(id);
      stop(`${id}: Not deployed: ${problem}.`);
    }
    if (outcome === 'unknown') {
      report.unknown.push({ id, live });
      stop(`${id}: It is not known whether this was deployed: ${problem}. The live version is now ${live}. Look at the server before you send it again.`);
    }
    // From here on the version exists, whatever the checks say. It is told at once, in case that they never end.
    report.accepted.push({ id, version });
    log(`Accepted: ${id} version ${version}`);
    try {
      await verify(server, app, version);
    } catch (error) {
      stop(`${id}: Version ${version} was accepted, but not verified: ${error.message}. Look at the server before you send it again.`);
    }
    report.verified.push({ id, version });
    log(`Live: ${id} version ${version}`);
  }
  log(summaryOf(report));
  return report;
}
