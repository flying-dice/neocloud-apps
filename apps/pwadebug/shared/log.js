// The shared log: every page and install variant writes what it saw to the app's node (api/log), so it can be read
// from a computer. Entries are queued and sent once a second, and on pagehide with keepalive. Plain JavaScript with no
// imports, like measure.js.

/**
 * `page` names the writer ("app", or a variant's id); `endpoint` is api/log relative to the page.
 * Returns { write(text), entries, subscribe(fn) }: `entries` keeps this page load's lines, newest last.
 */
export function createLog({ page, endpoint }) {
  const session = Math.random().toString(36).slice(2, 8);
  const entries = [];
  const subscribers = new Set();
  let queue = [];
  let timer = 0;

  const send = keepalive => {
    clearTimeout(timer);
    timer = 0;
    if (!queue.length) return;
    const lines = queue;
    queue = [];
    fetch(endpoint, {
      method: 'POST', keepalive,
      headers: { 'content-type': 'application/json', 'x-pwadebug': 'log' },
      body: JSON.stringify({ session, page, lines }),
    }).catch(() => { queue = lines.concat(queue); });
  };

  const write = text => {
    const entry = { at: Date.now(), text: String(text) };
    entries.push(entry);
    if (entries.length > 200) entries.shift();
    queue.push(entry);
    if (!timer) timer = setTimeout(() => send(false), 1000);
    subscribers.forEach(fn => fn(entries));
  };

  addEventListener('pagehide', () => send(true));
  write(`session ${session} started on ${location.pathname}; ${navigator.userAgent}`);
  return {
    session,
    entries,
    write,
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
  };
}

/** The log's newest entries, newest first. */
export async function readLog(endpoint) {
  const response = await fetch(endpoint, { cache: 'no-store' });
  if (!response.ok) throw new Error(`The log didn't load (${response.status}).`);
  return response.json();
}

export async function clearLog(endpoint) {
  const response = await fetch(endpoint, { method: 'DELETE', headers: { 'x-pwadebug': 'log' } });
  if (!response.ok) throw new Error(`The log wasn't cleared (${response.status}).`);
}
