import { test, expect } from '@playwright/test';
import { prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { FIRST_CREATED_ID } from './fixtures.js';
import { openNotes } from './setup.js';

const editor = page => page.locator('textarea[aria-label="Note"]');
const ipadList = prototypeScreens(new URL('../../', import.meta.url), 'iPad (7th generation)').find(screen => screen.id === 'list');
const firstCreatedNote = 'notes/' + FIRST_CREATED_ID;
const offline = { status: 500, body: { error: 'Offline' } };

test('001 · pinned first, newest first, with one-line summaries at 320 points', async ({ page }) => {
  await openNotes(page, 'list');
  await page.setViewportSize({ width: 320, height: 700 });
  const titles = page.locator('.note .title');
  await expect(titles).toHaveCount(13);
  expect((await titles.allTextContents()).slice(0, 4)).toEqual([
    'Shopping', 'Shell rollout', 'Christmas cards', 'Call the plumber about the boiler',
  ]);
  await expect(page.getByTestId('note-4')).toContainText('No additional text');
  await expect(page.getByTestId('note-5').locator('.time')).toHaveText('Yesterday');
  for (const [id, field] of [[8, '.title'], [8, '.preview'], [11, '.name']]) {
    const line = page.getByTestId('note-' + id).locator(field);
    await expect(line).toHaveCSS('text-overflow', 'ellipsis');
    expect(await line.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('002 · compose in Work, warn at 19,000 and keep only 20,000 characters', async ({ page }) => {
  const api = await openNotes(page, 'folder');
  await page.getByTestId('compose').click();
  const note = editor(page);
  await expect(note).toBeFocused();
  const text = 'x'.repeat(20_000);
  await note.fill(text.slice(0, 18_999));
  await expect(page.getByText(/of 20,000 characters/)).toHaveCount(0);
  await note.fill(text.slice(0, 19_000));
  await expect(page.getByText('19,000 of 20,000 characters')).toBeVisible();
  await note.fill(text + 'discard');
  await expect(note).toHaveValue(text);
  await expect(page.getByText(/Text beyond this isn’t kept/)).toBeVisible();
  expect(await note.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect.poll(() => api('GET', firstCreatedNote).text.length).toBe(20_000);
  expect(api('GET', firstCreatedNote).folder).toBe(2);
});

test('002 · losing focus flushes typing before the debounce', async ({ page }) => {
  const api = await openNotes(page, 'note');
  const now = await page.evaluate(() => Date.now());
  await page.clock.install({ time: new Date(now) });
  await page.clock.pauseAt(new Date(now + 60_000));
  await editor(page).fill('Revised list');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(() => api('GET', 'notes/3').text).toBe('Revised list');
});

test('002 · reopening reads the saved text and blank drafts are removed for good', async ({ page }) => {
  const api = await openNotes(page, 'empty');
  await page.getByTestId('compose').click();
  await editor(page).fill('  \nWeekend plans\n\nWalk');
  const back = page.getByRole('button', { name: 'All Notes' });
  await expect.poll(() => api('GET', firstCreatedNote).text).toContain('Weekend plans');
  await back.click();
  await expect(editor(page)).toHaveCount(0);
  const row = page.getByTestId('note-' + FIRST_CREATED_ID);
  await expect(row.locator('.title')).toHaveText('Weekend plans');
  await expect(row.locator('.preview')).toHaveText('Walk');
  await row.click();
  await expect(editor(page)).toHaveValue('  \nWeekend plans\n\nWalk');
  await editor(page).fill('   ');
  await expect.poll(() => api('GET', firstCreatedNote).text).toBe('   ');
  await back.click();
  await expect(page.getByText('No Notes', { exact: true })).toBeVisible();
  await expect.poll(() => api('GET', firstCreatedNote).status).toBe(404);
});

test('002 · leaving an untouched note removes it without moving it to trash', async ({ page }) => {
  const api = await openNotes(page, 'compose');
  await expect(editor(page)).toHaveValue('');
  await page.getByRole('button', { name: 'All Notes' }).click();
  await expect(editor(page)).toHaveCount(0);
  await expect.poll(() => api('GET', firstCreatedNote).status).toBe(404);
});

test('002 · an unchanged note keeps its edit time and a new one defaults to Notes', async ({ page }) => {
  const api = await openNotes(page, 'note');
  const meta = page.locator('.meta');
  const before = await meta.innerText();
  const edited = api('GET', 'notes/3').edited;
  const note = editor(page);
  const original = await note.inputValue();
  await note.fill(original + '!');
  await note.fill(original);
  await page.waitForResponse(r => r.request().method() === 'PUT');
  expect(api('GET', 'notes/3').edited).toBe(edited);
  await expect(meta).toHaveText(before);
  await page.getByTestId('compose').click();
  await expect(page.locator('textarea:focus')).toHaveValue('');
  expect(api('GET', firstCreatedNote).folder).toBe(1);
});

test('003 · exclude deleted notes and clear a long search on compose', async ({ page }) => {
  await openNotes(page, 'list');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('Parking');
  await expect(page.getByText('No Results for “Parking”')).toBeVisible();
  await search.fill('long'.repeat(100));
  await expect(page.getByText('No Results for “' + 'long'.repeat(100) + '”')).toBeVisible();
  await page.getByTestId('compose').click();
  await expect(editor(page)).toBeFocused();
  await page.getByRole('button', { name: 'All Notes' }).click();
  await expect(search).toHaveValue('');
});

test('003 · changing folders clears a search and the default folder has no delete menu', async ({ page }) => {
  await openNotes(page, 'search');
  const search = page.getByRole('textbox', { name: 'Search' });
  await expect(search).toHaveValue('milk');
  await page.getByRole('button', { name: 'Folders' }).click();
  await page.getByTestId('folder-1').click();
  await expect(search).toHaveValue('');
  await expect(page.getByTestId('note-3')).toBeVisible();
  await expect(page.getByTestId('list-more')).toHaveCount(0);
});

test('004 and 006 · pin and move from the list without changing the edit time', async ({ page }) => {
  const api = await openNotes(page, 'list');
  const row = page.getByTestId('note-3');
  const time = await row.locator('.time').innerText();
  await row.click({ button: 'right' });
  await page.getByText('Pin Note', { exact: true }).click();
  await expect(page.locator('.note .title').nth(1)).toHaveText('Christmas cards');
  await row.click({ button: 'right' });
  await page.getByText('Move to Folder', { exact: true }).click();
  await page.getByText('Recipes', { exact: true }).filter({ visible: true }).last().click();
  await expect(row.locator('.name')).toHaveText('Recipes');
  await expect(row.locator('.time')).toHaveText(time);
  expect(api('GET', 'notes/3')).toMatchObject({ pinned: true, folder: 3 });
  await expect(editor(page)).toHaveCount(0);
});

test('005 · refuse blank names and cap the name at 60 characters', async ({ page }) => {
  await openNotes(page, 'new-folder');
  const name = page.getByRole('textbox', { name: 'Name' });
  await name.fill('   ');
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
  await name.fill('a'.repeat(61));
  await expect(name).toHaveValue('a'.repeat(60));
});

for (const name of ['All Notes', 'Recently Deleted', 'wOrK']) {
  test('005 · keep a refused folder name for correction — ' + name, async ({ page }) => {
    await openNotes(page, 'new-folder');
    const field = page.getByRole('textbox', { name: 'Name' });
    await field.fill(name);
    await page.getByRole('button', { name: 'Save' }).click();
    const taken = name === 'wOrK' ? 'Work' : name;
    await expect(page.getByText('The name “' + taken + '” is already taken. Please choose a different name.')).toBeVisible();
    await page.getByRole('button', { name: 'OK' }).click();
    await expect(field).toHaveValue(name);
  });
}

test('005 and 007 · a note whose folder was deleted recovers into Notes', async ({ page }) => {
  const api = await openNotes(page, 'delete-folder');
  await expect(page.getByText('Its 3 notes will move to Recently Deleted.')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByTestId('note-2')).toHaveCount(0);
  await page.getByRole('button', { name: 'Folders' }).click();
  await expect(page.getByTestId('folder-2')).toHaveCount(0);
  await page.getByTestId('folder-deleted').click();
  await expect(page.getByText('5 Notes', { exact: true })).toBeVisible();
  await page.getByTestId('note-2').click();
  await page.getByTestId('recover').click();
  await expect(page.getByText(/^Notes ·/)).toBeVisible();
  await expect(editor(page)).toHaveValue(/^Shell rollout/);
  expect(api('GET', 'notes/2')).toMatchObject({ folder: 1, pinned: false, deleted: null });
});

test('006 · moving an open note out of Work keeps its text and updates the folder', async ({ page }) => {
  await openNotes(page, 'folder');
  await page.getByTestId('note-5').click();
  const text = await editor(page).inputValue();
  await page.getByTestId('note-more').click();
  await page.getByText('Move to Folder', { exact: true }).click();
  await page.getByText('Recipes', { exact: true }).filter({ visible: true }).last().click();
  await expect(page.getByText(/^Recipes ·/)).toBeVisible();
  await expect(editor(page)).toHaveValue(text);
  await page.getByRole('button', { name: 'Work' }).click();
  await expect(page.getByTestId('note-5')).toHaveCount(0);
});

test('007 · Command-Z restores a deleted pin', async ({ page }) => {
  const api = await openNotes(page, 'list');
  await page.getByTestId('note-1').click();
  await page.getByTestId('note-more').click();
  await page.getByText('Delete', { exact: true }).click();
  await expect(page.getByTestId('note-1')).toHaveCount(0);
  await expect.poll(() => api('GET', 'notes/1').pinned).toBe(false);
  await page.keyboard.press('Meta+z');
  // A board poll can show the recovered row before the separate pin request completes.
  await expect(page.getByTestId('note-1')).toBeVisible();
  await expect.poll(() => api('GET', 'notes/1').pinned).toBe(true);
});

test('007 · deleted notes are read-only and cannot be composed or moved', async ({ page }) => {
  await openNotes(page, 'deleted');
  await expect(page.getByTestId('compose')).toHaveAttribute('disabled', '');
  await page.getByTestId('note-20').click();
  await expect(page.getByTestId('recover')).toBeVisible();
  await expect(editor(page)).toHaveCount(0);
  await expect(page.getByTestId('note-more')).toHaveCount(0);
  await expect(page.getByText(/^Deleted \d/)).toBeVisible();
  await expect(page.getByText(/^Edited \d/)).toBeVisible();
});

test('009 · retry a failed load in place', async ({ page }) => {
  let down = true;
  await openNotes(page, 'list', serve => (...args) => down ? offline : serve(...args));
  await expect(page.getByText('Notes Didn’t Load')).toHaveCount(1);
  down = false;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByTestId('note-1')).toBeVisible();
  await expect(page.getByText('Notes Didn’t Load')).toHaveCount(0);
});

test('009 · an agent update cannot replace a failed draft and retry saves it', async ({ page }) => {
  let down = true;
  const api = await openNotes(page, 'note', serve => (method, ...args) =>
    down && method === 'PUT' ? offline : serve(method, ...args));
  await editor(page).fill('Keep me');
  const retry = page.getByTestId('save-retry');
  await expect(retry).toBeVisible();
  api('PUT', 'notes/3', { text: 'Agent edit' });
  const refresh = await page.waitForResponse(/api\/board$/);
  await refresh.finished();
  await expect(page.getByTestId('note-3').locator('.title')).toHaveText('Agent edit');
  await expect(editor(page)).toHaveValue('Keep me');
  down = false;
  await retry.click();
  await expect.poll(() => api('GET', 'notes/3').text).toBe('Keep me');
  await expect(retry).toHaveCount(0);
});

test('009 · choosing another note while a save has failed asks first', async ({ page }) => {
  await openNotes(page, ipadList, serve =>
    (method, ...args) => method === 'PUT' ? offline : serve(method, ...args));
  await page.getByTestId('note-3').click();
  await editor(page).fill('Do not lose this');
  await expect(page.getByTestId('save-retry')).toBeVisible();
  await page.getByTestId('note-5').click();
  await expect(page.getByRole('button', { name: 'Stay' })).toBeVisible();
  await page.getByRole('button', { name: 'Stay' }).click();
  await expect(editor(page)).toHaveValue('Do not lose this');
});

test('010 · refresh an open note and list after a connection drop', async ({ page }) => {
  let down = false;
  const api = await openNotes(page, 'note', serve => (...args) => down ? offline : serve(...args));
  await expect(editor(page)).toHaveValue(/^Christmas cards/);
  down = true;
  await page.waitForResponse(r => r.url().endsWith('/api/board') && r.status() === 500, { timeout: 3000 });
  api('PUT', 'notes/3', { text: 'Christmas cards\nSent today' });
  const created = api('POST', 'notes', { folder: 1 });
  api('PUT', 'notes/' + created.id, { text: 'Agent reminder' });
  down = false;
  await expect(editor(page)).toHaveValue(/Sent today$/, { timeout: 3000 });
  await page.getByRole('button', { name: 'All Notes' }).click();
  await expect(page.getByText('Agent reminder')).toBeVisible();
});

test('015 · focus and return to the same note on iPad', async ({ page }) => {
  await openNotes(page, ipadList);
  const row = page.getByTestId('note-3');
  await row.click();
  const expand = page.getByTestId('expand');
  await expand.click();
  await expect(row).not.toBeInViewport();
  await expect(editor(page)).toHaveValue(/^Christmas cards/);
  await expand.click();
  await expect(row).toBeInViewport();
  await expect(editor(page)).toHaveValue(/^Christmas cards/);
});

test('015 · hiding and showing folders preserves the selection and editor', async ({ page }) => {
  await openNotes(page, ipadList);
  await page.setViewportSize({ width: 1180, height: 810 });
  const show = page.getByRole('button', { name: 'Show Sidebar' });
  const hide = page.getByRole('button', { name: 'Hide Sidebar' });
  const work = page.getByTestId('folder-2');
  await show.click();
  await work.click();
  await page.getByTestId('note-5').click();
  await expect(editor(page)).toHaveValue(/^Review notes/);
  await hide.click();
  await expect(work).not.toBeInViewport();
  await show.click();
  await expect(work).toBeInViewport();
  await expect(work).toHaveAttribute('selected', '');
  await expect(editor(page)).toHaveValue(/^Review notes/);
});
