// The prototype's sample keychain (requirements/prototype/Sources/Model.swift) in the API's shapes (app/main.luau), so
// the web UI shows what the prototype shows while it is checked against its spec. The list comes in the prototype's
// order, so each row gets the prototype's number (item-1 … item-11). Every password is an obviously fake sample.
// Each test owns its list and simulated store, including across reloads.
//
// `fixture` (screens.json's web.fixture): hold (the keychain never answers a reveal, add or delete), refuse-delete,
// empty (no items), opening (health never answers), unavailable (no credential store on the node).
const TEXT = 'text', LOCKED = 'locked', NOT_TEXT = 'not-text';
const sample = [
  ['github.com', 'alex@example.com', TEXT, 'sample-Il1O0-correct-horse'],
  ['github.com', 'build-bot', TEXT, 'ghp_SAMPLEonlyNOTreal000000000000'],
  ['host10.lan', 'admin', TEXT, 'sample-admin-10'],
  ['host2.lan', 'admin', TEXT, 'sample-admin-2'],
  ['mail.example.com', 'alex@example.com', LOCKED],
  ['nas.home', 'admin', TEXT, 'sample nas passphrase with spaces'],
  ['registry.example.com', 'build-bot', NOT_TEXT],
  ['router.local', 'admin', TEXT, 'sample-router'],
  ['staging-database-cluster.eu-west.internal.example.com', 'deploy-automation-service-account', TEXT, 'sample-' + 'x7Kq9'.repeat(18)],
  ['vpn.example.com', 'alex@example.com', TEXT, 'sample-vpn'],
];
// Held by the keychain but not listed (adding it with no password lists it), and listed but no longer held.
const unlisted = [['ci.example.com', 'build-bot', TEXT, 'sample-ci']];
const gone = ['wiki.example.com', 'alex@example.com'];

const key = (service, account) => service.toLowerCase() + '\u001f' + account;
const never = () => new Promise(() => {});
const words = {
  locked: 'The keychain is locked or said no. Unlock it, then try again.',
  notText: 'This password isn’t text, so it can’t be shown.',
  gone: 'The keychain no longer has this password. Delete the item, then add it again if you still need it.',
  missing: 'The keychain has no password for this service and account. Type one to keep it.',
  held: 'The keychain already has a password for this service and account. Leave the password empty to list it here.',
  deleteRefused: 'The keychain didn’t delete this item. Unlock it, then try again.',
};

/** Answers the app's requests (check.js openScreen's `api`) in the state the screen's fixture names. */
export function keychainApi(fixture) {
  let listed = fixture === 'empty' ? [] : [...sample.map(([service, account]) => ({ service, account })), { service: gone[0], account: gone[1] }];
  const held = new Map(fixture === 'empty' ? [] : [...sample, ...unlisted].map(([service, account, kind, password]) => [key(service, account), { kind, password }]));
  const list = () => ({ items: listed.slice() });
  return (method, path, body) => {
    if (method === 'GET' && path === 'health') {
      if (fixture === 'opening') return never();
      if (fixture === 'unavailable') return { status: 'ok', readiness: 'partial', credential_access: false,
        reason: 'This node has no Secret Service running, so there is nowhere to keep passwords.' };
      return { status: 'ok', readiness: 'ready', credential_access: true, capabilities: ['list', 'add', 'delete', 'reveal'] };
    }
    if (method === 'GET' && path === 'items') return list();
    if (method !== 'POST') return undefined;
    if (fixture === 'hold') return never();
    const secret = held.get(key(body?.service ?? '', body?.account ?? ''));
    if (path === 'items/reveal') {
      if (!secret) return { status: 404, body: { error: words.gone } };
      if (secret.kind === LOCKED) return { status: 423, body: { error: words.locked } };
      if (secret.kind === NOT_TEXT) return { status: 422, body: { error: words.notText } };
      return { password: secret.password };
    }
    if (path === 'items') {
      if (!body?.password && !secret) return { status: 404, body: { error: words.missing } };
      if (body?.password && secret) return { status: 409, body: { error: words.held } };
      const { service, account, password } = body;
      if (password) held.set(key(service, account), { kind: TEXT, password });
      listed.push({ service, account });
      return list();
    }
    if (path === 'items/remove') {
      if (fixture === 'refuse-delete') return { status: 423, body: { error: words.deleteRefused } };
      const id = key(body.service, body.account);
      held.delete(id);
      listed = listed.filter(item => key(item.service, item.account) !== id);
      return list();
    }
    return undefined;
  };
}

// Keep sample values inside this page, including on the copied screen.
export function mockClipboard(page) {
  return page.addInitScript(() => {
    let text = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async readText() { return text; },
        async writeText(value) { text = value; },
      },
    });
  });
}
