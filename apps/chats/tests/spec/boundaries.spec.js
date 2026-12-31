import { test, expect } from '@playwright/test';
import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { featureStep } from '@neocloud/tooling/prototype-features';
import { chatsApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function open(page, id, { seed, intercept } = {}) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error('Unknown Chats screen ' + id);
  const api = chatsApi(prototypeNow(screen));
  seed?.(api);
  await openScreen(page, screen, { api: (method, path, body) =>
    intercept?.(method, path, body) ?? api(method, path, body) });
  return api;
}
async function tap(page, ...names) {
  for (const name of names) await featureStep(page, { action: { tap: name }, text: 'Tap ' + name });
}
const field = (page, id = 'composer') => page.getByTestId(id + '-field').locator('input');
const refused = { status: 409, body: { error: 'Fixture refused the change.' } };

test.describe('Hide the chat list on iPad', () => {
  test('Full Screen returns to the same position in a long list', async ({ page }) => {
    await open(page, 'list', { seed(api) {
      for (let index = 0; index < 24; index++) {
        const { id } = api('POST', 'chats', { agent: 1, text: 'Sample ' + index });
        api('PATCH', 'chats/' + id, { working: false });
      }
    } });
    await page.setViewportSize({ width: 1366, height: 1024 });
    const row = page.getByTestId('chat-18');
    await expect(row).not.toBeInViewport();
    await row.click();
    await expect(page.getByTestId('expand')).toBeVisible();
    const position = async () => (await row.boundingBox())?.y;
    const before = await position();
    await tap(page, 'Full Screen');
    await expect(row).not.toBeInViewport();
    await tap(page, 'Exit Full Screen');
    await expect(row).toBeInViewport();
    await expect.poll(position).toBeCloseTo(before, 0);
  });

  for (const colorScheme of ['light', 'dark']) {
    test('Full Screen keeps the conversation and filter in ' + colorScheme, async ({ page }) => {
      await open(page, 'list');
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 1366, height: 1024 });
      const list = page.getByTestId('chats-list');
      const filters = page.getByTestId('filters');
      const sidebar = page.locator('nc-bar-button-item[image="sidebar.leading"]:visible');
      await expect(list).toBeInViewport();
      await expect(filters).not.toBeInViewport();
      await expect(page.locator('[slot="secondary"]').getByTestId('compose')).toBeInViewport();
      await sidebar.first().click();
      await expect(filters).toBeInViewport();
      await page.getByTestId('filter-archived').click();
      await expect(page.getByTestId('filter-archived')).toHaveJSProperty('current', true);
      await page.getByTestId('chat-15').click();
      const transcript = page.getByText('Can we cache the dependency install in CI?', { exact: true });
      await expect(transcript).toBeVisible();
      await expect(page.getByTestId('conversation').getByTestId('compose')).toBeInViewport();
      await tap(page, 'Full Screen');
      await expect(list).not.toBeInViewport();
      await expect(filters).not.toBeInViewport();
      await expect(transcript).toBeVisible();
      await tap(page, 'Exit Full Screen');
      await expect(list).toBeInViewport();
      await expect(page.getByTestId('chat-15')).toBeInViewport();
      await expect(page.getByTestId('chat-18')).toHaveCount(0);
      await expect(transcript).toBeVisible();
    });
  }
});

test.describe('Delete a conversation', () => {
  test('Two selected chats need confirmation and stay gone after reload', async ({ page }) => {
    const api = await open(page, 'filters', { seed: api => api('PATCH', 'chats/14', { deleted: true }) });
    await tap(page, 'Recently Deleted', 'More', 'Select Chats', 'Old migration notes', 'Rename the settings module', 'Delete');
    await expect(page.getByText('Delete 2 chats for good?', { exact: true })).toBeVisible();
    await expect(page.getByText('You can’t undo this.')).toBeVisible();
    const deleted = () => api('GET', 'agents').chats.filter(c => c.deleted).map(c => c.title).sort();
    expect(deleted()).toEqual(['Old migration notes', 'Rename the settings module']);
    await tap(page, 'Delete');
    await expect.poll(deleted).toEqual([]);
    await page.reload();
    await tap(page, 'Filters', 'Recently Deleted');
    await expect(page.getByText('No Recently Deleted', { exact: true })).toBeVisible();
    await expect(page.getByTestId('chat-16')).toHaveCount(0);
    await expect(page.getByTestId('chat-14')).toHaveCount(0);
  });

  test('Refusing permanent deletion leaves the chat available', async ({ page }) => {
    let attempts = 0;
    await open(page, 'filters', { intercept(method) {
      if (method === 'DELETE') { attempts++; return refused; }
    } });
    await tap(page, 'Recently Deleted', 'More', 'Select Chats', 'Old migration notes', 'Delete', 'Delete');
    await expect(page.getByText(refused.body.error)).toBeVisible();
    expect(attempts).toBe(1);
    await tap(page, 'OK');
    await expect(page.getByTestId('chat-16')).toBeVisible();
  });

  test('A partial refusal still deletes the other selected chat', async ({ page }) => {
    const api = await open(page, 'filters', {
      seed: api => api('PATCH', 'chats/14', { deleted: true }),
      intercept: (method, path) => method === 'DELETE' && path === 'chats/16' ? refused : undefined,
    });
    await tap(page, 'Recently Deleted', 'More', 'Select Chats', 'Old migration notes', 'Rename the settings module', 'Delete', 'Delete');
    await expect(page.getByText(refused.body.error)).toBeVisible();
    await tap(page, 'OK');
    await expect(page.getByTestId('chat-16')).toBeVisible();
    await expect(page.getByTestId('chat-14')).toHaveCount(0);
    await expect.poll(() => api('GET', 'chats/14').status).toBe(404);
  });

  test('A refused move to Recently Deleted restores the original list', async ({ page }) => {
    await open(page, 'group-details', { intercept: (method, path, body) => body?.deleted ? refused : undefined });
    await tap(page, 'Delete this Conversation', 'Delete Conversation');
    await expect(page.getByText(refused.body.error)).toBeVisible();
    await tap(page, 'OK');
    await expect(page.getByTestId('chat-18')).toBeVisible();
  });
});

test.describe('Organise chats', () => {
  test('Retry recovers from a temporary board failure', async ({ page }) => {
    let reads = 0;
    await open(page, 'list', { intercept: (_, path) => path === 'agents' && ++reads === 1 ? refused : undefined });
    await tap(page, 'Try Again');
    await expect(page.getByTestId('chat-18')).toBeVisible();
    expect(reads).toBe(2);
  });

  test('Opening an unread chat saves its read status', async ({ page }) => {
    const api = await open(page, 'list');
    expect(api('GET', 'chats/12').unread).toBe(true);
    await page.getByTestId('chat-12').click();
    await expect.poll(() => api('GET', 'chats/12').unread).toBe(false);
  });
});

test.describe('Compose messages', () => {
  test('Unsupported assistant cannot start a conversation', async ({ page }) => {
    await open(page, 'compose');
    await expect(page.getByTestId('suggest-3')).toBeVisible();
    await expect(page.getByTestId('suggest-3')).toHaveJSProperty('disabled', true);
  });

  test('The first message opens the new conversation', async ({ page }) => {
    const api = await open(page, 'compose');
    await page.getByTestId('suggest-1').click();
    await field(page, 'compose').fill('Review sample');
    await page.getByTestId('compose-send').click();
    await expect(page.getByTestId('conversation').getByText('Review sample', { exact: true }).first()).toBeVisible();
    await expect.poll(() => api('GET', 'agents').chats.filter(c => c.title === 'Review sample').map(c => c.agent)).toEqual([1]);
  });

  test('Binary and oversized files stay out of a draft', async ({ page }) => {
    await open(page, 'group');
    await field(page).fill('Keep my draft');
    await page.getByTestId('conversation').locator('input[type=file][multiple]:not([webkitdirectory])').setInputFiles([
      { name: 'binary', mimeType: 'application/octet-stream', buffer: Buffer.from([0]) },
      { name: 'large', mimeType: 'text/plain', buffer: Buffer.alloc(200001, 'a') },
    ]);
    await expect(page.getByRole('alert')).toHaveText('Not attached: binary isn’t text, large is too large.');
    await expect(field(page)).toHaveValue('Keep my draft');
    await expect(page.getByLabel('Attachments')).toHaveCount(0);
  });

  test('A refused message returns to the draft', async ({ page }) => {
    await open(page, 'group', { intercept: (_, path) => path.endsWith('/messages') ? refused : undefined });
    await field(page).fill('Try again later');
    await page.getByTestId('composer-send').click();
    await expect(page.getByText(refused.body.error)).toBeVisible();
    await expect(field(page)).toHaveValue('Try again later');
  });

  test('Only a poll brings the reply into the open transcript', async ({ page }) => {
    const api = await open(page, 'group');
    await field(page).fill('  Sample request  ');
    await page.getByTestId('composer-send').click();
    await expect(page.getByTestId('composer-stop')).toBeVisible();
    const saved = api('GET', 'chats/18');
    expect(saved.items.at(-1).text).toBe('Sample request');
    api('PATCH', 'chats/18', { working: false, items: [...saved.items,
      { id: 'reply', kind: 'agent', text: 'Sample reply', at: saved.updated, from: 4 }] });
    await expect(page.getByText('Sample reply', { exact: true })).toBeVisible();
    await expect(page.getByTestId('composer-stop')).toBeHidden();
  });

  test('Stop ends work on the selected chat', async ({ page }) => {
    const api = await open(page, 'list');
    await page.getByTestId('chat-13').click();
    await page.getByTestId('composer-stop').click();
    await expect.poll(() => api('GET', 'chats/13').working).toBe(false);
    await expect(page.getByTestId('composer-stop')).toBeHidden();
  });
});

test.describe('Chats whose assistant can’t run here', () => {
  const reason = 'This server can’t run containers.';
  // The board with these `providers`, and the requests the page makes.
  async function openChats(page, { providers = { container: { supported: false, reason } }, working = false, intercept } = {}) {
    const requests = [];
    let board;
    const api = await open(page, 'list', {
      seed(fixture) { board = fixture; if (working) fixture('PATCH', 'chats/14', { working: true }); },
      intercept(method, path) {
        requests.push(method + ' ' + path);
        return path === 'agents' ? { ...board('GET', 'agents'), providers } : intercept?.(method, path);
      },
    });
    const reads = () => requests.filter(request => request === 'GET chats/14').length;
    const writes = () => requests.filter(request => !request.startsWith('GET '));
    // Longer than two polls.
    const expectNoPolling = async () => {
      const before = reads();
      await page.waitForTimeout(2500);
      expect(reads()).toBe(before);
    };
    return { api, reads, writes, expectNoPolling };
  }

  test('An imported working chat isn’t polled, and Stop ends its turn', async ({ page }) => {
    const { api, reads, writes, expectNoPolling } = await openChats(page, { working: true });
    // Once for the list.
    await expect.poll(reads).toBe(1);
    await expectNoPolling();
    await page.getByTestId('chat-14').click();
    await expect(page.getByText(reason)).toBeVisible();
    // And once on opening it.
    await expect.poll(reads).toBe(2);
    await expectNoPolling();
    await page.getByTestId('composer-stop').click();
    await expect.poll(() => api('GET', 'chats/14').working).toBe(false);
    await expect(page.getByTestId('composer-stop')).toBeHidden();
    await expectNoPolling();
    expect(writes()).toEqual(['POST chats/14/cancel']);
  });

  for (const [name, providers] of [['No providers', null], ['An unsupported provider without a reason', { container: { supported: false } }]]) {
    test(name + ' leaves the chat unavailable', async ({ page }) => {
      const { reads, expectNoPolling } = await openChats(page, { providers, working: true });
      await page.getByTestId('chat-14').click();
      await expect(page.getByText('This assistant can’t chat on this node.')).toBeVisible();
      await expect(field(page)).toBeDisabled();
      await expect.poll(reads).toBe(2);
      await expectNoPolling();
    });
  }

  test('A run the server can’t do isn’t polled', async ({ page }) => {
    const error = 'This server can’t run assistants.';
    const { reads, expectNoPolling } = await openChats(page, { providers: { container: { supported: true } },
      intercept: (_, path) => path.endsWith('/run') ? { status: 501, body: { error } } : undefined });
    await page.getByTestId('chat-14').click();
    await expect.poll(reads).toBe(2);
    await field(page).fill('Sample request');
    await page.getByTestId('composer-send').click();
    await expect(page.getByRole('alert')).toHaveText(error);
    await expectNoPolling();
    await expect(page.getByTestId('composer-stop')).toBeVisible();
  });

  test('Permission mode and effort are saved while sending stays off', async ({ page }) => {
    const { api, writes } = await openChats(page);
    const menu = page.getByTestId('composer-menu');
    const choose = async (setting, value) => {
      await menu.click();
      await page.getByRole('menuitem', { name: setting }).click();
      await page.getByRole('menuitemradio', { name: value, exact: true }).click();
      await expect(page.getByRole('menuitemradio')).toHaveCount(0);
    };
    await page.getByTestId('chat-14').click();
    await expect(page.getByText(reason)).toBeVisible();
    await expect(field(page)).toBeDisabled();
    await menu.click();
    await expect(page.getByRole('menuitem', { name: 'Permission Mode' })).toBeVisible();
    for (const name of ['Slash Commands', 'Add Folder', 'Add Files or Photos']) {
      await expect(page.getByRole('menuitem', { name })).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem')).toHaveCount(0);
    await choose('Permission Mode', 'Plan');
    await expect.poll(() => api('GET', 'chats/14').mode).toBe('Plan');
    await choose('Effort', 'High');
    await expect.poll(() => api('GET', 'chats/14').effort).toBe('High');
    await expect(field(page)).toBeDisabled();
    await expect(page.getByTestId('composer-send')).toHaveCount(0);
    expect(writes()).toEqual(['PATCH chats/14', 'PATCH chats/14']);
    await page.reload();
    await page.getByTestId('chat-14').click();
    await menu.click();
    await expect(page.getByRole('menuitem', { name: 'Permission Mode' })).toContainText('Plan');
    await expect(page.getByRole('menuitem', { name: 'Effort' })).toContainText('High');
  });
});

test.describe('Inspect conversations', () => {
  test('Saving a trimmed group name survives a fresh load', async ({ page }) => {
    const api = await open(page, 'group-details');
    await tap(page, 'Change Name and Photo');
    const name = page.locator('nc-text-field[aria-label="Name"] input');
    await name.fill('   ');
    await expect(page.locator('nc-row').filter({ hasText: 'Save Name' })).toHaveJSProperty('disabled', true);
    await name.fill('  Review group  ');
    await tap(page, 'Save Name');
    await expect.poll(() => api('GET', 'chats/18').title).toBe('Review group');
    await page.reload();
    await expect(page.getByTestId('chat-18')).toHaveAttribute('aria-label', /Review group/);
  });
});
