import { expect, test } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { keychainApi, mockClipboard } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function start(page, id, api = keychainApi()) {
  const screen = screens.find(screen => screen.id === id);
  if (!screen) throw new Error(`Unknown Keychain screen: ${id}`);
  await openScreen(page, screen, { api });
}
const field = (page, name) => page.getByLabel(name, { exact: true });
const sample = 'sample-Il1O0-correct-horse';

test('Browse and search in natural order without reading passwords', async ({ page }) => {
  const reads = [];
  page.on('request', request => {
    if (request.url().endsWith('/items/reveal')) reads.push(request.url());
  });
  await start(page, 'list');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('ÁDMIN');
  const rows = page.locator('nc-row[data-testid^="item-"]');
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toHaveAttribute('aria-label', 'host2.lan, admin');
  await expect(rows.nth(1)).toHaveAttribute('aria-label', 'host10.lan, admin');
  await search.fill('   ');
  await expect(rows).toHaveCount(11);
  await page.getByTestId('item-1').click();
  await expect(page.getByTestId('show')).toBeVisible();
  expect(reads).toEqual([]);
});

for (const [id, reason] of [[7, 'This password isn’t text'], [11, 'Delete the item, then add it again']]) {
  test(`Show a refusal for item ${id}`, async ({ page }) => {
    await start(page, 'list');
    await page.getByTestId(`item-${id}`).click();
    await page.getByTestId('show').click();
    await expect(page.getByText(reason)).toBeVisible();
    await expect(page.getByText('Copy Password')).toHaveCount(0);
  });
}

test('Ignore a reveal that finishes after leaving the app', async ({ page }) => {
  const api = keychainApi();
  // A completed network request can precede the store's JSON read and Svelte's render.
  await page.addInitScript(() => {
    const read = Response.prototype.json;
    Response.prototype.json = async function () {
      const data = await read.call(this);
      if (this.url.endsWith('/items/reveal')) {
        requestAnimationFrame(() => { window.revealProcessed = true; });
      }
      return data;
    };
  });
  const gate = Promise.withResolvers();
  await start(page, 'item', async (...args) => {
    if (args[1] === 'items/reveal') await gate.promise;
    return api(...args);
  });
  await page.getByTestId('show').click();
  await expect(page.getByText('It may ask you to allow this.')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  gate.resolve();
  await page.waitForFunction(() => window.revealProcessed);
  await expect(page.getByTestId('show')).toBeVisible();
  await expect(page.getByText(sample)).toHaveCount(0);
});

async function startCopied(page) {
  await mockClipboard(page);
  await start(page, 'copied');
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await expect.poll(clipboard).toBe(sample);
  return clipboard;
}

test('Hide clears the copied password', async ({ page }) => {
  const clipboard = await startCopied(page);
  await page.getByTestId('hide').click();
  await expect.poll(clipboard).toBe('');
});

test.describe('Add an item', () => {
  for (const [name, limit] of [['Service', 200], ['Account', 200], ['Password', 4000]]) {
    test(`Count emoji once at the ${name} limit`, async ({ page }) => {
      await start(page, 'add');
      const values = { Service: 'sample.test', Account: 'tester', Password: 'fiction' };
      values[name] = '🙂'.repeat(limit);
      for (const [label, value] of Object.entries(values)) await field(page, label).fill(value);
      await field(page, name).fill(values[name] + 'x');
      const save = page.getByTestId('add-save');
      await save.click();
      const message = page.getByText(`Use ${limit.toLocaleString('en')} characters or fewer for the ${name.toLowerCase()}.`);
      await expect(message).toBeVisible();
      await field(page, name).fill(values[name]);
      await expect(message).toHaveCount(0);
      await save.click();
      await expect(page.getByTestId('show')).toBeVisible();
      await page.reload();
      await page.getByTestId('item-12').click();
      await page.getByTestId('show').click();
      await expect(page.getByText(values.Password, { exact: true })).toBeVisible();
    });
  }

  test('Keep the draft when an unlisted password already exists', async ({ page }) => {
    await start(page, 'add');
    await field(page, 'Service').fill('ci.example.com');
    await field(page, 'Account').fill('build-bot');
    await field(page, 'Password').fill('fiction');
    await page.getByTestId('add-save').click();
    await expect(page.getByText('Leave the password empty to list it here.')).toBeVisible();
    await expect(field(page, 'Password')).toHaveValue('fiction');
    await expect(field(page, 'Password')).toHaveAttribute('type', 'password');
  });
});

test('Reject unreadable health data and allow retry', async ({ page }) => {
  const api = keychainApi();
  let checks = 0;
  await start(page, 'list', (method, path, body) => {
    if (path === 'health' && ++checks === 1) return {};
    return api(method, path, body);
  });
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByTestId('item-1')).toBeVisible();
  expect(checks).toBe(2);
});

test('Hiding leaves newer clipboard text alone', async ({ page }) => {
  const clipboard = await startCopied(page);
  await page.evaluate(() => navigator.clipboard.writeText('newer text'));
  expect(await clipboard()).toBe('newer text');
  await page.getByTestId('hide').click();
  await expect(page.getByTestId('show')).toBeVisible();
  test.fail(true, '#28: Hide clears the clipboard even when another copy has replaced the password.');
  expect(await clipboard()).toBe('newer text');
});

test('An agent addition appears in an open list', async ({ page }) => {
  const api = keychainApi();
  await start(page, 'list', api);
  await expect(page.getByTestId('item-1')).toBeVisible();
  const entry = { service: 'agent.test', account: 'tester' };
  api('POST', 'items', { ...entry, password: 'invented' });
  expect(api('GET', 'items').items).toContainEqual(entry);
  test.fail(true, '#28: An open list never refreshes after another client adds an item.');
  await expect(page.getByText(entry.service, { exact: true })).toBeVisible();
});

test('Deleting an item removes it from the next list too', async ({ page }) => {
  await start(page, 'delete');
  await page.getByRole('button', { name: 'Delete Item', exact: true }).last().click();
  await expect(page.getByTestId('item-3')).toBeVisible();
  await expect(page.getByTestId('item-4')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('item-1')).toBeVisible();
  await expect(page.getByText('host2.lan', { exact: true })).toHaveCount(0);
});

test('A password alone requires a discard decision', async ({ page }) => {
  await start(page, 'add');
  await field(page, 'Password').fill('fiction');
  await page.getByTestId('add-cancel').click();
  await page.getByRole('button', { name: 'Keep Editing' }).click();
  await expect(field(page, 'Password')).toHaveValue('fiction');
  await field(page, 'Service').fill('   ');
  await field(page, 'Account').fill('tester');
  await expect(page.getByTestId('add-save')).toHaveAttribute('disabled', '');
});

test('An interrupted save can be retried without retyping', async ({ page }) => {
  const api = keychainApi();
  let attempts = 0;
  await start(page, 'add', (method, path, body) => {
    if (method === 'POST' && path === 'items' && ++attempts === 1) return { status: 503, body: {} };
    return api(method, path, body);
  });
  await field(page, 'Service').fill('sample.test');
  await field(page, 'Account').fill('tester');
  await field(page, 'Password').fill('fiction');
  await page.getByTestId('add-save').click();
  await expect(page.getByText('The node didn’t answer. Try again.')).toBeVisible();
  await expect(field(page, 'Password')).toHaveValue('fiction');
  await page.getByTestId('add-save').click();
  await expect(page.getByTestId('show')).toBeVisible();
  expect(attempts).toBe(2);
});

test('An outstanding save locks the form until the node answers', async ({ page }) => {
  await start(page, 'adding', keychainApi('hold'));
  await expect(page.getByTestId('add-save')).toHaveCount(0);
  await expect(page.getByTestId('add-cancel')).toHaveAttribute('disabled', '');
  for (const name of ['Service', 'Account', 'Password']) await expect(field(page, name)).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(field(page, 'Service')).toBeVisible();
  await expect(page.getByText('Discard Changes')).toHaveCount(0);
});
