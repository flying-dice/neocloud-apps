import { test, expect } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { pagesApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function start(page, id, api) {
  const screen = screens.find(item => item.id === id);
  if (!screen) throw new Error('Unknown Pages screen ' + id);
  api ??= pagesApi(screen.web?.api);
  await openScreen(page, screen, { api });
  return api;
}

const board = api => api('GET', 'workspace/sites');
const field = (page, name) => page.getByRole('textbox', { name, exact: true });
const rows = page => page.locator('nc-row[data-testid^="site-"]');
const refused = { status: 503, body: { error: 'Node busy' } };

test('001 • Resume serving after another client finishes rebuilding', async ({ page }) => {
  const rebuilding = pagesApi('rebuilding');
  const ready = pagesApi();
  let finished = false;
  await start(page, 'rebuilding', (...args) => (finished ? ready : rebuilding)(...args));
  const blog = page.getByTestId('site-1');
  await expect(blog).toHaveAttribute('aria-label', 'Blog, Not served yet');
  await expect(page.getByTestId('add-site')).toHaveAttribute('disabled');
  finished = true;
  await expect(blog).toHaveAttribute('aria-label', /studio.local:8081/, { timeout: 7500 });
  await expect(page.getByTestId('add-site')).not.toHaveAttribute('disabled');
});

test('002 • Sort sites and pick up a rename on the next refresh', async ({ page }) => {
  const api = await start(page, 'list');
  const order = () => rows(page).evaluateAll(items => items.map(item => item.dataset.testid));
  await expect.poll(order).toEqual([1, 9, 2, 3, 4, 8, 6, 5, 7].map(id => 'site-' + id));
  await api('PATCH', 'workspace/sites/2', { name: 'atlas' });
  await expect(rows(page).first()).toHaveAttribute('aria-label', /^atlas,/, { timeout: 7500 });
});

for (const address of ['studio.local:8081', 'blog.home:8080']) {
  test('003 • Open ' + address + ' over HTTP', async ({ page }) => {
    const api = pagesApi();
    await api('PUT', 'workspace/settings', { sharedPort: 8080 });
    await page.addInitScript(() => { window.open = (...args) => { window.opened = args; return null; }; });
    await start(page, 'site', api);
    await page.getByText(address, { exact: true }).click();
    expect(await page.evaluate(() => window.opened)).toEqual(['http://' + address + '/', '_blank', 'noopener']);
  });
}

test.describe('004 • Add a site', () => {
  for (const [name, value, message] of [
    ['Port', '0', 'The port is a number from 1 to 65535, like 8081.'],
    ['Port', '65536', 'The port is a number from 1 to 65535, like 8081.'],
    ['Port', '80', 'Port 80 is the port for hostnames. Choose another.'],
    ['Port', '8083', 'Port 8083 is the own port of Photos.'],
    ['Hostnames', 'BLOG.home.', 'blog.home belongs to Blog already.'],
    ['Hostnames', '-bad', '“-bad” is not a hostname. Use letters, digits, hyphens and dots, like blog.home.'],
    ['Hostnames', 'a'.repeat(64), 'Each part of a hostname can be 63 characters at most.'],
    ['Hostnames', Array.from({ length: 21 }, (_, i) => 'host' + i).join(','), 'Use 20 hostnames or fewer.'],
    ['Folder', '/child/..', 'Choose a folder, not the root of the disk.'],
    ['Folder', 'relative', 'Use the full path of a folder, like /Users/me/Sites/blog.'],
    ['Name', 'n'.repeat(81), 'Use 80 characters or fewer for the name.'],
  ]) {
    test('Refuse ' + name + ' ' + value.slice(0, 20), async ({ page }) => {
      await start(page, 'new');
      await field(page, 'Name').fill('Atlas');
      await field(page, 'Folder').fill('/Users/me/Sites/docs');
      await field(page, 'Port').fill('65535');
      await expect(page.getByTestId('save-site')).not.toHaveAttribute('disabled');
      await field(page, name).fill(value);
      await expect(page.getByText(message, { exact: true })).toBeVisible();
      await expect(page.getByTestId('save-site')).toHaveAttribute('disabled');
    });
  }

  test('Stop offering new sites at the limit', async ({ page }) => {
    const api = pagesApi('empty');
    for (let i = 1; i <= 100; i++) {
      await api('POST', 'workspace/sites', { name: 'Site ' + i, folder: '/Users/me/Sites/docs', port: 9000 + i, hostnames: [] });
    }
    await start(page, 'list', api);
    await expect(page.getByTestId('site-1')).toBeVisible();
    await expect(page.getByTestId('add-site')).toHaveAttribute('disabled');
  });

  test('Publish normalized addresses and open the new site', async ({ page }) => {
    const api = await start(page, 'search');
    await page.getByTestId('add-site').click();
    await field(page, 'Name').fill(' Atlas ');
    await field(page, 'Folder').fill('/Users/me/Sites/./docs/');
    await expect(page.getByTestId('save-site')).toHaveAttribute('disabled');
    await field(page, 'Hostnames').fill('Z.test. a.TEST, z.test');
    const request = page.waitForRequest(r => r.method() === 'POST' && r.url().endsWith('/workspace/sites'));
    await page.getByTestId('save-site').click();
    expect((await request).headers()['x-workspace-request']).toBe('1');
    await expect(page.getByTestId('site')).toHaveJSProperty('title', 'Atlas');
    expect((await board(api)).sites.find(site => site.name === 'Atlas')).toMatchObject({
      enabled: true, folder: '/Users/me/Sites/docs', port: 0, hostnames: ['a.test', 'z.test'],
    });
    await expect(page.getByTestId('site-sheet')).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Atlas' })).toBeChecked();
    // The back button appears before the push animation finishes accepting navigation.
    await page.evaluate(() => Promise.allSettled(document.getAnimations()
      .filter(animation => animation.effect?.getTiming().iterations !== Infinity)
      .map(animation => animation.finished)));
    await page.getByRole('button', { name: 'All Sites' }).click();
    await expect(field(page, 'Search')).toHaveValue('');
    await expect(rows(page)).toHaveCount(10);
  });

  test('Correct a refused folder without losing the name or port', async ({ page }) => {
    await start(page, 'new-refused');
    await expect(field(page, 'Name')).toHaveValue('Notes');
    await expect(field(page, 'Port')).toHaveValue('8095');
    await field(page, 'Folder').fill('/Users/me/Sites/docs');
    await page.getByTestId('save-site').click();
    await expect(page.getByTestId('site')).toHaveJSProperty('title', 'Notes');
  });
});

test('005 • Rename a disabled site without changing its port or turning it on', async ({ page }) => {
  const api = await start(page, 'site-off');
  await page.getByTestId('edit').click();
  await expect(field(page, 'Name')).toHaveValue('Photos');
  await expect(page.getByTestId('save-site')).toHaveAttribute('disabled');
  await field(page, 'Name').fill('Gallery');
  await page.getByTestId('save-site').click();
  await expect(page.getByTestId('site')).toHaveJSProperty('title', 'Gallery');
  expect((await board(api)).sites.find(site => site.id === 3)).toMatchObject({ name: 'Gallery', enabled: false, port: 8083 });
});

test.describe('006 • Switch a site', () => {
  test('Start and stop the last site without deleting it', async ({ page }) => {
    const api = await start(page, 'site', pagesApi('all-off'));
    const toggle = page.getByTestId('site-switch');
    await toggle.click();
    await expect(page.getByText('Served to everyone on your network.')).toBeVisible();
    expect((await board(api)).server.state).toBe('running');
    await toggle.click();
    await expect(page.getByText('The site is off.', { exact: false })).toBeVisible();
    const state = await board(api);
    expect(state.server.state).toBe('absent');
    expect(state.sites).toHaveLength(9);
  });

  test('Lock other changes until the switch completes', async ({ page }) => {
    await start(page, 'changing-site');
    await expect(page.getByText('Turning off Blog…')).toBeVisible();
    await expect(page.getByTestId('edit')).toHaveAttribute('disabled');
    await expect(page.getByTestId('remove-site')).toHaveJSProperty('disabled', true);
  });

  test('Undo an optimistic change when refused', async ({ page }) => {
    const api = pagesApi();
    await start(page, 'site', (method, ...args) => method === 'PATCH' ? refused : api(method, ...args));
    await page.getByTestId('site-switch').click();
    await expect(page.getByText('Node busy')).toBeVisible();
    await expect(page.getByText('Served to everyone on your network.')).toBeVisible();
  });
});

test('007 • Confirm removal and return to the remaining sites', async ({ page }) => {
  const api = await start(page, 'remove');
  await page.getByRole('button', { name: 'Remove Site', exact: true }).last().click();
  await expect(rows(page)).toHaveCount(8);
  await expect(page.getByTestId('site-1')).toHaveCount(0);
  expect((await board(api)).sites.map(site => site.name)).not.toContain('Blog');
});

test('008 • Close without a prompt after restoring the original name', async ({ page }) => {
  await start(page, 'edit');
  await field(page, 'Name').fill('Journal');
  await field(page, 'Name').fill('Blog');
  await page.getByTestId('cancel-site').click();
  await expect(field(page, 'Name')).toBeHidden();
  await expect(page.getByTestId('edit')).toBeVisible();
});

test('008 • Preserve a draft after Escape and Keep Editing', async ({ page }) => {
  await start(page, 'edit');
  await field(page, 'Name').fill('Journal');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Keep Editing' }).click();
  await expect(field(page, 'Name')).toHaveValue('Journal');
});

test('009 • Recover a stopped server without losing sites', async ({ page }) => {
  const api = await start(page, 'stopped');
  await page.getByTestId('try-again').click();
  await expect(page.getByTestId('site-1')).toHaveAttribute('aria-label', /blog.home/);
  expect((await board(api)).server.state).toBe('running');
});

test('010 • Remote Docker cannot report a local folder missing', async ({ page }) => {
  const api = pagesApi();
  await api('PUT', 'workspace/settings', { docker: 'ssh://host.test' });
  await start(page, 'list', api);
  await expect(page.getByTestId('site-4')).toHaveAttribute('aria-label', 'Portfolio, studio.local:8090');
});

test.describe('011 • Port for hostnames', () => {
  test('Require a different valid port before saving', async ({ page }) => {
    await start(page, 'settings-port');
    await expect(field(page, 'Port')).toHaveValue('80');
    const save = page.getByTestId('save-setting');
    await expect(save).toHaveAttribute('disabled');
    await field(page, 'Port').fill('65536');
    await expect(save).toHaveAttribute('disabled');
    await expect(page.getByText('The port is a number from 1 to 65535, like 8081.')).toBeVisible();
  });

  test('Keep the old port until Save', async ({ page }) => {
    const api = await start(page, 'settings-port');
    await field(page, 'Port').fill('65535');
    expect((await board(api)).server.sharedPort).toBe(80);
    await page.getByTestId('save-setting').click();
    await expect(page.getByTestId('setting-port')).toHaveJSProperty('value', '65535');
    expect((await board(api)).server.sharedPort).toBe(65535);
  });
});

test('012 • Refuse malformed Docker addresses and switch back from a remote host', async ({ page }) => {
  const api = await start(page, 'settings-docker');
  await page.getByTestId('docker-another').click();
  await field(page, 'Address').fill('https://host.test');
  const save = page.getByTestId('save-setting');
  await expect(save).toHaveAttribute('disabled');
  await field(page, 'Address').fill('ssh://host.test');
  expect((await board(api)).server.docker).toBeNull();
  await save.click();
  const docker = page.getByTestId('setting-docker');
  await expect(docker).toHaveJSProperty('value', 'host.test');
  expect((await board(api)).server.docker).toBe('ssh://host.test');
  await docker.click();
  await page.getByTestId('docker-this').click();
  await save.click();
  await expect(docker).toHaveJSProperty('value', 'This Machine');
  expect((await board(api)).server.docker).toBeNull();
});

test.describe('013 • Server log', () => {
  test('Append lines in order without manual refresh', async ({ page }) => {
    const api = pagesApi();
    const lines = ['first', 'second'];
    await start(page, 'log', (method, path) => path === 'workspace/log' ? { lines } : api(method, path));
    const log = page.locator('pre.log');
    await expect(log).toHaveJSProperty('textContent', 'first\nsecond');
    lines.push('third');
    await expect(log).toHaveJSProperty('textContent', 'first\nsecond\nthird', { timeout: 5500 });
  });

  test('Retain the last log on error and retry', async ({ page }) => {
    const api = pagesApi('log-failed');
    let recovered = false;
    await start(page, 'log-failed', (method, path) =>
      recovered && path === 'workspace/log' ? { lines: ['recovered'] } : api(method, path));
    await expect(page.locator('pre.log')).toContainText('missing.html');
    recovered = true;
    await page.getByRole('button', { name: 'Try Again' }).click();
    await expect(page.locator('pre.log')).toHaveText('recovered');
    await expect(page.getByText('The log couldn’t be read. This is what it said last.')).toBeHidden();
  });
});

test('014 • Narrow by folder, hostname and name without submitting', async ({ page }) => {
  await start(page, 'list');
  const search = field(page, 'Search');
  for (const [text, name] of [['SITES/BLO', 'Blog'], ['HandBOOK', 'Docs'], ['AllOTment', 'Recipes']]) {
    await search.fill(text);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toHaveAttribute('aria-label', new RegExp('^' + name));
  }
  await search.clear();
  await expect(rows(page)).toHaveCount(9);
});

test('015 • Retry a failed first read', async ({ page }) => {
  const api = pagesApi();
  let offline = true;
  await start(page, 'list', (...args) => offline ? refused : api(...args));
  await expect(page.getByText('Pages Didn’t Load')).toBeVisible();
  offline = false;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(rows(page)).toHaveCount(9);
});

test('019 • No publishing controls on a node without hosting', async ({ page }) => {
  await start(page, 'unavailable');
  await expect(page.getByText('Hosting Unavailable')).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add Site' })).not.toBeEnabled();
});
