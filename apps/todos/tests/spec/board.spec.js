import { expect, test } from '@playwright/test';
import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { todosApi } from './fixtures.js';

// Exercise the web boundary the prototype cannot drive: a second writer, reconnects, keyboard undo and saved values.
const screens = prototypeScreens(new URL('../../', import.meta.url));
async function open(page, id) {
  const screen = screens.find(s => s.id === id);
  const api = todosApi(prototypeNow(screen));
  await openScreen(page, screen, { api });
  return api;
}

test('010: polling closes a task completed elsewhere and shows the new task', async ({ page }) => {
  const api = await open(page, 'details');
  await expect(page.getByTestId('title')).toBeVisible();
  api('POST', 'todos/2/complete');
  api('POST', 'todos', { list: 2, title: 'Call the venue', notes: '', flagged: false, due: '' });
  await expect(page.getByTestId('title')).toBeHidden();
  await expect(page.getByText('Call the venue', { exact: true })).toBeVisible();
  await expect(page.getByTestId('todo-2')).toBeHidden();
});

test('010: after reconnecting a deleted list gives way to All', async ({ page }) => {
  const api = await open(page, 'list');
  await expect(page.getByTestId('todo-2')).toBeVisible();
  api('DELETE', 'lists/2');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('todo-4')).toBeVisible();
  await expect(page.getByTestId('todo-2')).toBeHidden();
});

test('004 and 005: edits persist and invalid text never replaces the saved version', async ({ page }) => {
  const api = await open(page, 'details');
  const saved = () => api('GET', 'board').todos.find(t => t.id === 2);
  const title = page.getByTestId('title');
  const notes = page.getByTestId('notes');
  await title.fill('Check the release');
  await expect.poll(() => saved().title).toBe('Check the release');
  await title.blur();
  await title.fill('');
  await notes.focus();
  await expect(title).toHaveValue('Check the release');
  await notes.fill('n'.repeat(2000));
  await expect.poll(() => saved().notes.length).toBe(2000);
  await notes.fill('n'.repeat(2001));
  await expect(page.getByText('Notes can have at most 2,000 characters.')).toBeVisible();
  expect(saved().notes).toHaveLength(2000);
});

test('006: keyboard undo restores the deleted task with its original details', async ({ page }) => {
  const api = await open(page, 'details');
  const before = structuredClone(api('GET', 'board').todos);
  await page.getByTestId('delete-todo').click();
  await expect.poll(() => api('GET', 'board').todos.length).toBe(before.length - 1);
  await expect(page.getByTestId('title')).toBeHidden();
  await page.keyboard.press('Meta+z');
  await expect(page.getByTestId('todo-2')).toBeVisible();
  expect(api('GET', 'board').todos).toEqual(before);
});

test('014: a case-insensitive match in notes, no results and clearing the search', async ({ page }) => {
  await open(page, 'lists');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('DRAWER');
  await expect(page.getByTestId('todo-8')).toBeVisible();
  await expect(page.getByTestId('todo-2')).toBeHidden();
  await search.fill('unknown');
  await expect(page.getByText('No Results for “unknown”')).toBeVisible();
  await search.fill('');
  await expect(page.getByTestId('list-2')).toBeVisible();
});

test('015: saving a new name and colour keeps all the list’s tasks', async ({ page }) => {
  const api = await open(page, 'list-info');
  const before = structuredClone(api('GET', 'board').todos);
  await page.getByRole('textbox', { name: 'List Name' }).fill('Office');
  await page.getByTestId('colour-red').click();
  expect(api('GET', 'board').lists[1].name).toBe('Work');
  await page.getByTestId('save-list').click();
  await expect.poll(() => api('GET', 'board').lists[1]).toEqual({ id: 2, name: 'Office', colour: 'red' });
  await expect(page.getByTestId('list').locator('span[slot="title-view"]')).toHaveText('Office');
  expect(api('GET', 'board').todos).toEqual(before);
});

test('009: retry sends the same completion after the node recovers', async ({ page }) => {
  const screen = screens.find(s => s.id === 'refused');
  const api = todosApi(prototypeNow(screen));
  const attempts = [];
  await openScreen(page, screen, { api(method, path, body) {
    if (method !== 'GET') {
      attempts.push([method, path, body]);
      if (attempts.length === 1) return { status: 500, body: {} };
    }
    return api(method, path, body);
  } });
  await expect(page.getByTestId('todo-4')).toBeVisible();
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByText('No Todos', { exact: true })).toBeVisible();
  expect(attempts).toEqual([['POST', 'todos/4/complete', null], ['POST', 'todos/4/complete', null]]);
});

test('007: a list name accepts 60 characters and rejects 61', async ({ page }) => {
  const api = await open(page, 'new-list');
  const name = page.getByRole('textbox', { name: 'List Name' });
  await name.fill('x'.repeat(61));
  await expect(page.getByText('A list name can have at most 60 characters.')).toBeVisible();
  await name.fill('x'.repeat(60));
  await page.getByTestId('save-list').click();
  await expect.poll(() => api('GET', 'board').lists.at(-1).name).toBe('x'.repeat(60));
});

test('002 and 009: a refused addition keeps the draft available after dismissing the alert', async ({ page }) => {
  const screen = screens.find(s => s.id === 'adding');
  const api = todosApi(prototypeNow(screen), 'refuse-writes');
  await openScreen(page, screen, { api });
  const input = page.getByTestId('new-todo-field').locator('input');
  await input.fill('Reserve the hall');
  await page.getByTestId('done').click();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByTestId('todo-2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'OK' })).toBeHidden();
  // Only the missing draft is expected. A different value, broken setup or missing refusal still fails CI.
  const drafts = await input.evaluateAll(fields => fields.map(field => field.value));
  if (drafts.length) expect(drafts).toEqual(['Reserve the hall']);
  test.fail(true, '#28: dismissing a refused addition currently closes the editor and loses the draft.');
  expect(drafts).toHaveLength(1);
});

test('005: changing the flag and removing the date saves both fields', async ({ page }) => {
  const api = await open(page, 'details');
  const saved = () => api('GET', 'board').todos.find(t => t.id === 2);
  await page.locator('nc-switch[aria-label="Flag"]').click();
  await expect.poll(() => saved().flagged).toBe(true);
  await page.locator('nc-switch[aria-label^="Due Date"]').click();
  await expect.poll(() => saved().due).toBe('');
  expect(saved().flagged).toBe(true);
});

test('008: the last list has no delete action', async ({ page }) => {
  const screen = screens.find(s => s.id === 'more-menu');
  const api = todosApi(prototypeNow(screen));
  for (const id of [1, 3, 4]) api('DELETE', 'lists/' + id);
  await openScreen(page, screen, { api });
  await expect(page.getByText('Show List Info', { exact: true })).toBeVisible();
  await expect(page.getByText('Delete List', { exact: true })).toHaveCount(0);
});

test('001 and 003: completion puts the task first and restoring it keeps the original order', async ({ page }) => {
  await open(page, 'today');
  const rows = page.getByTestId('list').locator('nc-row[data-id]');
  const ids = () => rows.evaluateAll(elements => elements.map(e => e.dataset.id));
  await expect.poll(ids).toEqual(['1', '2']);
  const target = page.getByTestId('complete-2');
  const box = await target.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await target.click();
  await expect.poll(ids).toEqual(['1']);
  await page.getByRole('button', { name: 'Lists' }).click();
  await page.getByTestId('smart-completed').click();
  await expect.poll(ids).toEqual(['2', '9', '5']);
  await page.getByTestId('complete-2').click();
  await expect.poll(ids).toEqual(['9', '5']);
  await page.getByRole('button', { name: 'Lists' }).click();
  await page.getByTestId('list-2').click();
  await expect.poll(ids).toEqual(['2', '6', '7']);
});

for (const place of ['today', 'scheduled', 'flagged', 'all']) {
  test(`002: a task added in ${place} stays there and goes to the first list`, async ({ page }) => {
    const api = await open(page, 'lists');
    await page.getByTestId('smart-' + place).click();
    await page.getByTestId('list').getByTestId('new-todo').click();
    await page.getByTestId('new-todo-field').locator('input').fill('Send the invoice');
    await page.getByTestId('done').click();
    await expect(page.getByTestId('todo-10')).toBeVisible();
    const { todos } = api('GET', 'board');
    const today = todos.find(t => t.id === 2).due;
    expect(todos.find(t => t.id === 10)).toMatchObject({
      title: 'Send the invoice', list: 1, flagged: place === 'flagged',
      due: place === 'today' || place === 'scheduled' ? today : '',
    });
  });
}

test('009: retrying a failed load reads the board again', async ({ page }) => {
  const screen = screens.find(s => s.id === 'today');
  const api = todosApi(prototypeNow(screen));
  let available = false;
  await openScreen(page, screen, { api: (...args) => available ? api(...args) : { status: 500, body: {} } });
  await expect(page.getByText('Todos Didn’t Load')).toBeVisible();
  available = true;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByTestId('todo-2')).toBeVisible();
});

test('002: the overview rejects empty and overlong titles but saves 500 characters', async ({ page }) => {
  const api = await open(page, 'new-todo');
  const title = page.getByTestId('new-title');
  const add = page.getByTestId('add');
  await title.fill('   ');
  await expect(add).toHaveAttribute('disabled', '');
  await title.fill('x'.repeat(501));
  await expect(page.getByText('A title can have at most 500 characters.')).toBeVisible();
  await expect(add).toHaveAttribute('disabled', '');
  await title.fill('x'.repeat(500));
  await add.click();
  await expect.poll(() => api('GET', 'board').todos.at(-1)).toMatchObject({ title: 'x'.repeat(500), list: 1 });
});

test('004: an overlong edit restores the last saved title when focus leaves', async ({ page }) => {
  const api = await open(page, 'details');
  const title = page.getByTestId('title');
  await title.fill('x'.repeat(501));
  await expect(page.getByText('A title can have at most 500 characters.')).toBeVisible();
  await title.blur();
  await expect(title).toHaveValue('Review the rollout checklist');
  expect(api('GET', 'board').todos.find(t => t.id === 2).title).toBe('Review the rollout checklist');
});

test('007: cancelling a list with a chosen colour leaves the board unchanged', async ({ page }) => {
  const api = await open(page, 'new-list');
  const snapshot = structuredClone(api('GET', 'board'));
  await expect(page.getByRole('radio')).toHaveCount(7);
  await expect(page.getByTestId('colour-green')).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('textbox', { name: 'List Name' }).fill('Travel');
  await page.getByTestId('colour-red').click();
  await page.getByTestId('cancel').click();
  await expect(page.getByTestId('list-sheet')).toBeHidden();
  expect(api('GET', 'board')).toEqual(snapshot);
});

test('014: a search result opens the matching task and can be completed in place', async ({ page }) => {
  const api = await open(page, 'search');
  await page.getByTestId('complete-3').click();
  await expect(page.getByTestId('todo-3')).toBeHidden();
  await expect.poll(() => api('GET', 'board').todos.find(t => t.id === 3).completed).not.toBeNull();
  await page.getByTestId('todo-8').click();
  await expect(page.getByTestId('title')).toHaveValue('Renew the passport');
});

test('issue 34 intentional failure on proof branch only', () => { expect(1).toBe(2); });
