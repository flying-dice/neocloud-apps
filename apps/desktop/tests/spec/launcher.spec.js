import { test, expect } from '@playwright/test';
import { stubFrames, registry } from './fixtures.js';

const phone = { width: 402, height: 812 };
const tablet = { width: 1080, height: 810 };
const windowInset = 10;
const refreshMs = 20_000;
const tile = (page, id) => page.getByTestId('home-' + id);
const menu = (page, title = 'Notes') => page.getByRole('button', { name: title + ': window menu' });
const draft = (page, title = 'Notes') => page.getByTestId('window-' + title.toLowerCase()).frameLocator('iframe').getByLabel('Draft');

async function launch(page, { size = phone, entries = registry(), status = 200 } = {}) {
  await page.setViewportSize(size);
  await stubFrames(page);
  const server = { entries, status };
  await page.route('**/api/apps', route => route.fulfill({ status: server.status, json: server.entries }));
  await page.goto('/');
  return server;
}

async function action(page, name, title) {
  await menu(page, title).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

test.describe('Find apps', () => {
  test('only registered apps with URLs appear, sorted by title', async ({ page }) => {
    const entries = registry().reverse();
    await launch(page, { entries: [...entries, { key: 'missing', value: {} }] });
    await expect(page.getByRole('listitem')).toHaveCount(entries.length);
    await expect(page.locator('.home-app .label')).toHaveText(registry().map(entry => entry.value.title));
  });

  test('an empty registry explains why there are no tiles', async ({ page }) => {
    await launch(page, { entries: [] });
    await expect(page.getByRole('status')).toContainText('No apps yet');
    await expect(page.getByRole('listitem')).toHaveCount(0);
  });

  test('an unmatched search stays on Home until cleared', async ({ page }) => {
    await launch(page);
    const search = page.getByRole('searchbox');
    await search.fill('  nowhere  ');
    await search.press('Enter');
    await expect(page.getByRole('status')).toContainText('No apps match “nowhere”');
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(tile(page, 'notes')).toBeVisible();
  });

  test('Escape clears search and arrow keys move between apps', async ({ page }) => {
    await launch(page);
    const search = page.getByRole('searchbox');
    await search.fill('docker');
    await search.press('Escape');
    await expect(search).toHaveValue('');
    await tile(page, 'agents').press('ArrowRight');
    await expect(tile(page, 'containers')).toBeFocused();
  });

  test('a failed first request recovers on the next refresh', async ({ page }) => {
    await page.clock.install();
    const server = await launch(page, { status: 503 });
    await expect(page.getByText(/Couldn't load the apps/)).toBeVisible();
    server.status = 200;
    await page.clock.fastForward(refreshMs);
    await expect(tile(page, 'notes')).toBeVisible();
  });

  test('an outage leaves an open frame intact as registrations change', async ({ page }) => {
    await page.clock.install();
    const server = await launch(page);
    await tile(page, 'notes').click();
    await draft(page).fill('Keep me');
    server.status = 503;
    await page.clock.fastForward(refreshMs);
    await expect(page.getByText(/Couldn't load the apps/)).toBeVisible();
    await expect(draft(page)).toHaveValue('Keep me');
    server.status = 200;
    server.entries = [{ key: 'new', value: { title: 'New', url: '/frames/new' } }];
    await page.clock.fastForward(refreshMs);
    await page.keyboard.press('Control+k');
    await expect(tile(page, 'new')).toBeVisible();
    await expect(tile(page, 'notes')).toHaveCount(0);
    await expect(draft(page)).toHaveValue('Keep me');
  });
});

test.describe('Manage windows', () => {
  test('reselecting an app after Home preserves its draft in one frame', async ({ page }) => {
    await launch(page);
    await tile(page, 'notes').click();
    await draft(page).fill('Keep me');
    await action(page, 'Home Screen');
    await tile(page, 'notes').click();
    await expect(draft(page)).toHaveValue('Keep me');
    await expect(page.locator('iframe')).toHaveCount(1);
  });

  test('reload clears only the selected frame', async ({ page }) => {
    await launch(page);
    await tile(page, 'notes').click();
    await draft(page).fill('Keep me');
    await action(page, 'Home Screen');
    await tile(page, 'containers').click();
    await draft(page, 'Containers').fill('Replace me');
    await action(page, 'Reload', 'Containers');
    await expect(draft(page, 'Containers')).toHaveValue('');
    await expect(draft(page)).toHaveValue('Keep me');
  });

  test('closing the last window persists on reload', async ({ page }) => {
    await launch(page);
    await tile(page, 'notes').click();
    await action(page, 'Close');
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.reload();
    await expect(tile(page, 'notes')).toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('only registered windows return after reload', async ({ page }) => {
    const server = await launch(page);
    await tile(page, 'notes').click();
    await expect(draft(page)).toBeVisible();
    await page.reload();
    await expect(draft(page)).toBeVisible();
    server.entries = server.entries.filter(entry => entry.key !== 'notes');
    await page.reload();
    await expect(tile(page, 'agents')).toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('switching to phone width dismisses the layout menu and removes tablet choices', async ({ page }) => {
    await launch(page, { size: tablet });
    await tile(page, 'notes').click();
    await menu(page).click();
    await expect(page.getByRole('group', { name: 'Layout' })).toBeVisible();
    await page.setViewportSize(phone);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await menu(page).click();
    await expect(page.getByRole('menuitem', { name: 'Home Screen' })).toBeVisible();
    await expect(page.getByRole('menuitemradio')).toHaveCount(0);
  });

  test('split windows leave a gap and retain their sides across reload', async ({ page }) => {
    await launch(page, { size: tablet });
    for (const [id, title, side] of [['notes', 'Notes', 'Left'], ['containers', 'Containers', 'Right']]) {
      await tile(page, id).click();
      await menu(page, title).click();
      await page.getByRole('menuitemradio', { name: 'Split View ' + side }).click();
      await expect(page.getByTestId('window-' + id)).toHaveClass(/split/);
      if (side === 'Left') await page.getByTestId('home-bar').click();
    }
    await page.getByTestId('home-bar').click();
    await tile(page, 'notes').click();
    await page.reload();
    await expect.poll(async () => {
      const left = await page.getByTestId('window-notes').boundingBox();
      const right = await page.getByTestId('window-containers').boundingBox();
      return left && right && left.x + left.width < tablet.width / 2 && right.x > tablet.width / 2;
    }).toBe(true);
  });
});

test.describe('Window controls', () => {
  test('Escape dismisses the phone menu without reloading the app', async ({ page }) => {
    await launch(page);
    await tile(page, 'notes').click();
    await draft(page).fill('Keep me');
    await menu(page).click();
    const reload = page.getByRole('menuitem', { name: 'Reload' });
    await reload.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(draft(page)).toHaveValue('Keep me');
  });

  test('dragging to a tablet corner previews and applies a quarter layout', async ({ page }) => {
    await launch(page, { size: tablet });
    await tile(page, 'notes').click();
    const win = page.getByTestId('window-notes');
    await win.locator('header').hover({ position: { x: 80, y: 12 } });
    await page.mouse.down();
    await page.mouse.move(5, 5, { steps: 10 });
    await expect(page.getByTestId('snap-preview')).toHaveClass(/shown/);
    await page.mouse.up();
    await expect.poll(async () => {
      const box = await win.boundingBox();
      return box && box.x + box.width < tablet.width / 2 && box.y + box.height < tablet.height / 2;
    }).toBe(true);
    await expect(page.getByTestId('snap-preview')).not.toHaveClass(/shown/);
  });

  test('a resized window keeps its width after going full screen and back', async ({ page }) => {
    await launch(page, { size: tablet });
    await tile(page, 'notes').click();
    const win = page.getByTestId('window-notes');
    const width = async () => (await win.boundingBox()).width;
    const before = await width();
    await win.locator('.resize').hover();
    await page.mouse.down();
    await page.mouse.move(460, 500, { steps: 10 });
    await page.mouse.up();
    await expect.poll(width).toBeLessThan(before);
    const resized = await width();
    for (const [name, expected] of [['Full Screen', tablet.width - 2 * windowInset], ['Window', resized]]) {
      await menu(page).click();
      await page.getByRole('menuitemradio', { name, exact: true }).click();
      await expect.poll(width).toBe(expected);
    }
  });
});
