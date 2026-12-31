// Uploads staged apps to a NeoC2 NeoCloud server and checks that they are live (docs/neocloud-api.md in NeoC2).
//
// The host has no namespaces: an app deployed under its name replaces the live one. So dev and main are separate servers,
// and an upload starts only once the settings show that they are.

import { TARGETS } from './neoc2-stage.mjs';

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
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch { /* a proxy can answer too, and not in JSON */ }
    return { status: response.status, type: response.headers.get('content-type') ?? '', text, json };
  }

  /** A GET that has to answer 200. */
  async function read(path, longest) {
    let answer;
    try { answer = await send(path, { longest }); } catch (error) { throw new Error(`GET ${path} failed: ${clean(error.message)}`); }
    if (answer.status !== 200) throw new Error(`GET ${path} answered ${answer.status}: ${clean(answer.json?.error ?? answer.text)}`);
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

async function upload(server, { id, archive }) {
  let answer;
  let problem;
  try {
    answer = await server.send(`/api/apps/${id}/deployments`, { body: archive, longest: LONGEST_CHANGE });
  } catch (error) {
    problem = server.clean(error.message);
  }
  if (answer?.status === 201) {
    const { name, path, version } = answer.json ?? {};
    if (name === id && path === `/apps/${id}/` && Number.isSafeInteger(version) && version > 0) return version;
    problem = 'the answer names no new version of this app';
  } else if (answer) {
    problem = `the server answered ${answer.status}: ${server.clean(answer.json?.error ?? answer.text)}`;
    if (answer.status >= 300 && answer.status < 400) problem = `the server answered ${answer.status}, a redirect, which is never followed`;
    // Refusals change nothing. A success that isn't 201, or a failure of the database or of a proxy, says too little.
    if ((answer.status >= 300 && answer.status < 500) || answer.status === 503) throw new Error(`Not deployed: ${problem}.`);
  }
  // The server ends a change that has arrived, so this one may be live. A second upload could undo another person's.
  let live;
  try { live = await server.liveVersion(id); } catch (error) { live = `unknown (${error.message})`; }
  throw new Error(`It is not known whether this was deployed: ${problem}. The live version is now ${live ?? 'none'}. Look at the server before you send it again.`);
}

/**
 * The launcher lists the app. An app starts, and is live, also if it couldn't publish its entry: it only prints that. The
 * host shows an entry as soon as its version is live, so nothing has to be waited for here.
 */
async function verifyEntry(server, id, version) {
  const refuse = problem => {
    throw new Error(`Version ${version} is live, but it is not registered with the launcher: ${problem}. If desktop was not live before it, deploy desktop and then this app again.`);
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
  if (live !== version) throw new Error(`Version ${version} was deployed, but the live one is ${live ?? 'none'}.`);
  const page = await server.read(`/apps/${id}/index.html`);
  if (!page.type.startsWith('text/html') || !page.text) throw new Error(`Version ${version} is live, but its index.html is no page.`);
  if (id === 'apps') {
    // The launcher has no health route. Its list needs its handler and the registry.
    const { json } = await server.read('/apps/apps/api/apps');
    if (!Array.isArray(json)) throw new Error(`Version ${version} is live, but the launcher gives no list of apps.`);
    return;
  }
  const { json } = await server.read(`/apps/${id}/api/health`);
  if (json?.status !== 'ok') throw new Error(`Version ${version} is live, but /api/health does not say that it is ok.`);
  // The demos are opened by their URL only, and publish nothing.
  if (publishes) await verifyEntry(server, id, version);
}

/** Deploys staged apps one after the other, and stops at the first that fails. */
export async function deploy(staged, server, log = console.log) {
  const done = [];
  for (const app of staged) {
    try {
      const version = await upload(server, app);
      await verify(server, app, version);
      log(`Live: ${app.id} version ${version}`);
      done.push(app.id);
    } catch (error) {
      const rest = staged.slice(done.length + 1).map(({ id }) => id);
      throw new Error(`${app.id}: ${error.message}\nDeployed: ${done.join(', ') || 'none'}. Not tried: ${rest.join(', ') || 'none'}.`, { cause: error });
    }
  }
}
