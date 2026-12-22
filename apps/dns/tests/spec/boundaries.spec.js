import { test, expect } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { dnsApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function start(page, id, api) {
  const screen = screens.find(item => item.id === id);
  if (!screen) throw new Error('Unknown DNS screen ' + id);
  api ??= dnsApi(screen.web?.scenario);
  await openScreen(page, screen, { api });
  // openScreen passes only the path to the fixture. Preserve both query parameters on DELETE.
  await page.route(/\/api\/records\?/, async route => {
    const request = route.request();
    if (request.method() !== 'DELETE') return route.fallback();
    const result = api('DELETE', 'records', Object.fromEntries(new URL(request.url()).searchParams));
    await route.fulfill({ status: result.status ?? 200, json: result.body ?? result });
  });
  return api;
}

const input = (page, id) => page.getByTestId(id).locator('input');
const toggle = (page, id) => page.getByTestId(id).locator('nc-switch');
const rows = page => page.locator('nc-row[data-testid^="name-"]');
const draft = async (page, name, address) => {
  await input(page, 'name-field').fill(name);
  await input(page, 'address-field').fill(address);
};

test('002 • Stop and restart without losing names or settings', async ({ page }) => {
  const api = await start(page, 'places');
  const before = api.board();
  await toggle(page, 'server').click();
  await expect(page.getByTestId('server')).toHaveAttribute('aria-label', 'DNS Server, Off');
  await toggle(page, 'server').click();
  await expect(page.getByTestId('server')).toHaveAttribute('aria-label', 'DNS Server, Answering on port 53');
  expect(api.board()).toEqual(before);
});

for (const id of ['turning-on', 'turning-off', 'remaking', 'docker-unreachable', 'unavailable']) {
  test('002 • Block a second change while ' + id, async ({ page }) => {
    await start(page, id);
    await expect(page.getByTestId('server')).toHaveAttribute('aria-disabled', 'true');
  });
}

test('003 • Sort names naturally and IPv4 before IPv6', async ({ page }) => {
  const api = dnsApi();
  await start(page, 'names', (method, path) => {
    const board = api(method, path);
    board.records.reverse();
    return board;
  });
  await expect(rows(page)).toHaveCount(10);
  expect(await rows(page).evaluateAll(items => items.map(item => item.ariaLabel))).toEqual(
    api.board().records.map(({ name, address, subdomains }) => name + ', ' + address + (subdomains ? ' · Also *.' + name : '')));
});

test('004 • Wait for blur before rejecting ambiguous IPv4', async ({ page }) => {
  await start(page, 'new');
  await draft(page, 'desk.home', '192.168.001.010');
  const problem = page.getByText(/Not an IP address/);
  await expect(problem).toBeHidden();
  await input(page, 'address-field').blur();
  await expect(problem).toBeVisible();
  await expect(page.getByTestId('add')).toHaveAttribute('disabled', '');
});

for (const [scenario, id] of [['off', 'names'], ['docker', 'names'], ['unavailable', 'names'], [undefined, 'search-none']]) {
  test('004 • Keep a wildcard IPv6 answer with ' + (scenario ?? 'a nonmatching search'), async ({ page }) => {
    const api = dnsApi(scenario);
    await start(page, id, api);
    await page.getByTestId('new-name').click();
    await draft(page, 'NAS.Home.', 'fd00:0:0:0:0:0:0:12');
    await toggle(page, 'subdomains').click();
    await page.getByTestId('add').click();
    await expect(page.getByTestId('name').getByText('*.nas.home')).toBeVisible();
    expect(api.board().records.at(-1)).toEqual({ name: 'nas.home', address: 'fd00::12', subdomains: true });
  });
}

for (const full of [false, true]) {
  test('004 • Preserve typing after ' + (full ? 'a 501st record' : 'a duplicate'), async ({ page }) => {
    const api = dnsApi();
    if (full) for (let i = 0; i < 490; i++) api('POST', 'records', { name: 'n' + i, address: '::1', subdomains: false });
    await start(page, 'new', api);
    const address = full ? '::2' : 'fd00::10';
    await draft(page, 'nas.home', address);
    await page.getByTestId('add').click();
    await expect(page.getByText(full ? /before adding more than 500/ : /already held/)).toBeVisible();
    await expect(input(page, 'address-field')).toHaveValue(address);
    expect(api.board().records).toHaveLength(full ? 500 : 10);
  });
}

test('005 • Delete only the confirmed pair across refresh', async ({ page }) => {
  const api = await start(page, 'delete');
  const remaining = api.board().records.filter(record => record.address !== '192.168.1.20');
  await page.getByRole('button', { name: 'Delete This Address' }).last().click();
  await expect(rows(page)).toHaveCount(9);
  await page.waitForResponse(/\/api\/board$/);
  expect(api.board().records).toEqual(remaining);
  await expect(rows(page)).toHaveCount(9);
});

for (const port of ['1', '65535']) {
  test('007 • Save port ' + port + ' on a host without a server', async ({ page }) => {
    const api = await start(page, 'port', dnsApi('unavailable'));
    const field = input(page, 'port-field');
    await expect(page.getByTestId('save')).toHaveAttribute('disabled', '');
    for (const invalid of ['0', '65536', '1.5']) {
      await field.fill(invalid);
      await expect(page.getByText('A number from 1 to 65535.')).toBeVisible();
      await expect(page.getByTestId('save')).toHaveAttribute('disabled', '');
    }
    await field.fill(port);
    expect(api.board().settings.port).toBe(53);
    await page.getByTestId('save').click();
    await expect(page.getByTestId('place-port')).toContainText(port);
    expect(api.board().settings.port).toBe(Number(port));
  });
}

test('007 • Refuse hosts and save distinct upstream addresses in order', async ({ page }) => {
  const api = await start(page, 'upstream');
  await input(page, 'upstream-0').fill('dns.google');
  await expect(page.getByText('Not an IP address: dns.google.')).toBeVisible();
  await expect(page.getByTestId('save')).toHaveAttribute('disabled', '');
  await input(page, 'upstream-0').fill('fd00::1');
  await page.getByTestId('add-server').click();
  await input(page, 'upstream-2').fill('fd00::1');
  await page.getByTestId('save').click();
  await expect.poll(() => api.board().upstream).toEqual(['fd00::1', '9.9.9.9']);
});

test('007 • Save local-only resolution', async ({ page }) => {
  const api = await start(page, 'upstream');
  await input(page, 'upstream-0').clear();
  await input(page, 'upstream-1').clear();
  await expect(page.getByText(/answers only for your own names/)).toBeVisible();
  await page.getByTestId('save').click();
  await expect.poll(() => api.board().upstream).toEqual([]);
});

test('007 • Save logging immediately without Docker', async ({ page }) => {
  const api = await start(page, 'docker-unreachable');
  expect(api.board().settings.log_every).toBe(false);
  await toggle(page, 'log-every').click();
  await expect.poll(() => api.board().settings.log_every).toBe(true);
});

test('008 • Escape protects a wildcard-only draft', async ({ page }) => {
  await start(page, 'new');
  await toggle(page, 'subdomains').click();
  await expect(page.getByRole('switch', { name: 'Every Name Under It' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Keep Editing')).toBeVisible();
});

test('009 • Refresh selectable read-only log lines', async ({ page }) => {
  const api = dnsApi();
  let query = false;
  await start(page, 'log', (method, path) => {
    const reply = api(method, path);
    if (path === 'log' && query) reply.lines.push('nas.home A 192.168.1.10');
    return reply;
  });
  const log = page.locator('pre.log');
  await expect(log).toContainText('CoreDNS-1.11.3');
  await expect(log).toHaveCSS('user-select', 'text');
  await expect(log).not.toHaveAttribute('contenteditable');
  await expect(log).not.toContainText('nas.home');
  query = true;
  await expect(log).toContainText('nas.home A 192.168.1.10', { timeout: 2500 });
});

test('010 • Validate the Docker address before connecting', async ({ page }) => {
  const api = await start(page, 'docker');
  for (const text of ['Connected', '27.3.1', 'coredns/coredns:1.11.3']) await expect(page.getByText(text)).toBeVisible();
  const field = input(page, 'docker-field');
  await field.fill('not an engine');
  await expect(page.getByText('The address is not one Docker can be reached at.')).toBeVisible();
  await expect(page.getByTestId('connect')).toHaveAttribute('disabled', '');
  const address = 'tcp://192.0.2.1:2375';
  await field.fill(address);
  await page.getByTestId('connect').click();
  await expect(page.getByTestId('place-docker')).toContainText(address);
  expect(api.board().server.docker.address).toBe(address);
});

test('014 • Filter by address and restore all counts', async ({ page }) => {
  await start(page, 'names');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('FD00');
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByText('2 Names, 2 Addresses')).toBeVisible();
  await search.clear();
  await expect(rows(page)).toHaveCount(10);
  await expect(page.getByText('7 Names, 10 Addresses')).toBeVisible();
});

test('015 • Catch up on external changes after a failed poll', async ({ page }) => {
  const api = dnsApi();
  let offline = false;
  await start(page, 'names', (...args) => offline ? { status: 503, body: {} } : api(...args));
  offline = true;
  await page.waitForResponse(response => response.status() === 503);
  await expect(rows(page)).toHaveCount(10);
  api('POST', 'records', { name: 'external.home', address: '::2', subdomains: false });
  offline = false;
  await expect(page.getByText('external.home')).toBeVisible({ timeout: 2600 });
});

test('003 • Read names after a manual retry', async ({ page }) => {
  const api = dnsApi();
  let recovered = false;
  await start(page, 'names', (...args) => recovered ? api(...args) : { status: 503, body: {} });
  await expect(page.getByText('Names Didn’t Load')).toBeVisible();
  recovered = true;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(rows(page)).toHaveCount(10);
});

test('006 • Keep the warning when recovery is refused', async ({ page }) => {
  const api = dnsApi('notRunning');
  await start(page, 'not-running', (method, path) => path === 'server/retry'
    ? { status: 503, body: { error: 'Engine unavailable.' } } : api(method, path));
  await page.getByTestId('retry').click();
  await expect(page.getByText('Engine unavailable.')).toBeVisible();
  await expect(page.getByText('Port 53 is already taken on this machine.')).toBeVisible();
});

test('008 • Keep exactly what was typed after cancelling discard', async ({ page }) => {
  await start(page, 'discard');
  await page.getByText('Keep Editing').click();
  await expect(input(page, 'name-field')).toHaveValue('nas');
});

test('015 • Report a restart heard from Docker', async ({ page }) => {
  let api = dnsApi();
  await start(page, 'places', (...args) => api(...args));
  await expect(page.getByTestId('server')).toHaveAttribute('aria-label', /Answering/);
  api = dnsApi('restarting');
  await expect(page.getByText('Its log says why.')).toBeVisible({ timeout: 2500 });
});

test('007 • Stop offering another upstream at eight distinct addresses', async ({ page }) => {
  const api = await start(page, 'upstream');
  const expected = api.board().upstream;
  for (let i = 2; i < 8; i++) {
    await page.getByTestId('add-server').click();
    const address = '192.0.2.' + i;
    await input(page, 'upstream-' + i).fill(address);
    expected.push(address);
  }
  await expect(page.getByTestId('add-server')).toHaveCount(0);
  await page.getByTestId('save').click();
  await expect.poll(() => api.board().upstream).toEqual(expected);
});

test('008 • Escape closes an untouched draft immediately', async ({ page }) => {
  await start(page, 'new');
  await expect(input(page, 'name-field')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('new-name-sheet')).toHaveCount(0);
  await expect(rows(page)).toHaveCount(10);
});

test('010 • Explain why a disconnected engine cannot supply a log', async ({ page }) => {
  await start(page, 'log', dnsApi('docker'));
  await expect(page.getByTestId('log').getByText('The log comes from Docker. Your names and settings are kept.')).toBeVisible();
});

test('016 • Open names directly on a host without server capabilities', async ({ page }) => {
  const api = await start(page, 'names', dnsApi('unavailable'));
  await expect(rows(page)).toHaveCount(10);
  await page.getByRole('button', { name: 'DNS' }).click();
  await expect(page.getByTestId('place-docker')).toHaveCount(0);
  await toggle(page, 'log-every').click();
  await expect.poll(() => api.board().settings.log_every).toBe(true);
});
