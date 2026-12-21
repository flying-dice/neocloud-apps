import { test, expect } from '@playwright/test';
import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { projectsApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));

async function open(page, id, intercept) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error('Unknown Projects screen ' + id);
  const api = projectsApi(prototypeNow(screen), screen.web?.fixtures);
  await openScreen(page, screen, { api: intercept ? intercept(api) : api });
  return api;
}

test('001 › Leave a project removed elsewhere', async ({ page }) => {
  const api = await open(page, 'issues');
  api('DELETE', 'projects/1');
  await expect(page.getByTestId('project-APP')).toBeVisible();
  await expect(page.getByTestId('project-WEB')).toBeHidden();
});


test('002 › Keep a custom key while capping the name and key', async ({ page }) => {
  await open(page, 'new-project');
  const name = page.getByTestId('project-name').locator('input');
  const key = page.getByTestId('project-key').locator('input');
  await name.fill('River Bank');
  await expect(key).toHaveValue('RB');
  await key.fill('a b1234');
  await name.fill('R'.repeat(61));
  await expect(name).toHaveValue('R'.repeat(60));
  await expect(key).toHaveValue('AB123');
});


test('005 › Add two tasks after deletion without reusing a key', async ({ page }) => {
  const api = await open(page, 'adding');
  api('DELETE', 'issues/7');
  const field = page.getByTestId('new-issue').locator('input');
  for (const title of ['Review', 'Release']) {
    await field.fill(title);
    await field.press('Enter');
    await expect(field).toHaveValue('');
  }
  await field.fill('   ');
  await field.press('Enter');
  await expect(field).toBeHidden();
  expect(api('GET', 'workspace').issues.filter(i => i.project_id === 1).slice(6)).toEqual(
    ['Review', 'Release'].map((title, i) => expect.objectContaining({
      title, key: 'WEB-' + (8 + i), type: 'task', priority: 'medium', status: 'todo',
    })));
});


test('006 › Move an issue from the menu and persist only the status change', async ({ page }) => {
  const api = await open(page, 'issue-menu');
  const blog = () => api('GET', 'workspace').issues.find(issue => issue.key === 'WEB-4');
  const { updated, ...before } = blog();
  await page.getByText('Move to Done', { exact: true }).click();
  await expect.poll(blog).toMatchObject({ ...before, status: 'done' });
  await expect(page.locator('nc-section').filter({ has: page.locator('[aria-label="Done, 3"]') })
    .getByTestId('issue-WEB-4')).toBeVisible();
});


test('006 › Roll back a failed move and leave the original counts', async ({ page }) => {
  const api = await open(page, 'move-failed');
  await page.getByText('OK', { exact: true }).click();
  await expect(page.locator('nc-section').filter({ has: page.locator('[aria-label="In Progress, 2"]') })
    .getByTestId('issue-WEB-4')).toBeVisible();
  expect(api('GET', 'workspace').issues.find(i => i.key === 'WEB-4').status).toBe('doing');
});


test('007 › Narrow a key search down to no results', async ({ page }) => {
  await open(page, 'projects');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('web-2');
  await expect(page.getByText('Write the pricing copy', { exact: true })).toBeVisible();
  await search.fill('web-2000');
  await expect(page.getByText(/No Results for/)).toBeVisible();
  await expect(page.getByText('Write the pricing copy', { exact: true })).toBeHidden();
});


test('008 › Keep a capped title and restore it after a blank edit', async ({ page }) => {
  const api = await open(page, 'issue');
  const title = page.getByTestId('issue-title');
  await title.fill('X'.repeat(201));
  await title.blur();
  await expect.poll(() => api('GET', 'workspace').issues[0].title).toBe('X'.repeat(200));
  await title.fill('   ');
  await title.blur();
  await expect(title).toHaveValue('X'.repeat(200));
});


test('009 › Decline deletion and keep editing the same issue', async ({ page }) => {
  await open(page, 'delete-issue');
  await page.locator('nc-alert-controller').getByText('Cancel', { exact: true }).click();
  await expect(page.locator('nc-alert-controller')).toBeHidden();
  await expect(page.getByTestId('issue-title')).toHaveValue('Fix the footer links');
});


test('011 › Cap both fields and keep the draft after a refusal', async ({ page }) => {
  await open(page, 'new-page', api => (method, path, body) => method === 'POST'
    ? { status: 400, body: { error: 'The title is taken.' } } : api(method, path, body));
  const title = page.getByTestId('page-title'), body = page.getByTestId('page-body');
  await title.fill('T'.repeat(121));
  await body.fill('B'.repeat(20001));
  await page.getByTestId('page-done').click();
  await expect(page.getByText('The title is taken.')).toBeVisible();
  await expect(title).toHaveValue('T'.repeat(120));
  await expect(body).toHaveValue('B'.repeat(20000));
});


test('012 › Save a child under its parent', async ({ page }) => {
  const api = await open(page, 'page');
  await page.getByTestId('add-under').click();
  await page.getByTestId('page-title').fill('Spacing');
  await page.getByTestId('page-body').fill('Use a grid.');
  await page.getByTestId('page-done').click();
  await expect.poll(() => api('GET', 'workspace').pages.at(-1)).toMatchObject({
    project_id: 1, parent_id: 1, title: 'Spacing', body: 'Use a grid.',
  });
});


test('013 › Decline deletion and keep the page tree', async ({ page }) => {
  const api = await open(page, 'delete-page');
  await page.locator('nc-alert-controller').getByText('Cancel', { exact: true }).click();
  await expect(page.locator('nc-alert-controller')).toBeHidden();
  await expect(page.getByTestId('page-title')).toHaveValue('Design');
  expect(api('GET', 'workspace').pages.filter(p => p.parent_id === 1).map(p => p.title)).toEqual(['Colours', 'Typography']);
});


test('014 › Keep editing a project, then discard it', async ({ page }) => {
  const api = await open(page, 'new-project');
  const name = page.getByTestId('project-name').locator('input');
  await name.fill('River Bank');
  await page.getByTestId('new-project-cancel').click();
  await page.getByText('Keep Editing', { exact: true }).click();
  await expect(name).toHaveValue('River Bank');
  await page.getByTestId('new-project-cancel').click();
  await page.getByText('Discard Changes', { exact: true }).click();
  await expect(name).toBeHidden();
  expect(api('GET', 'workspace').projects.map(p => p.name)).not.toContain('River Bank');
});


test('015 › Keep text available to copy after a remote deletion', async ({ page }) => {
  const api = await open(page, 'page-gone');
  const body = page.getByTestId('page-body');
  const typed = await body.inputValue();
  api.afterSteps();
  await expect(page.getByText(/This page was deleted elsewhere/)).toBeVisible();
  await expect(body).toHaveValue(typed);
  await expect(page.getByTestId('page-done')).toHaveAttribute('disabled', '');
});


test('015 › Retry the first request when the node returns', async ({ page }) => {
  let offline = true;
  await open(page, 'projects', api => (...args) => offline ? { status: 500, body: {} } : api(...args));
  await expect(page.getByText('Projects Didn’t Load')).toBeVisible();
  offline = false;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByTestId('project-WEB')).toBeVisible();
});


test('021 › An agent adds a task without reopening the project', async ({ page }) => {
  const api = await open(page, 'issues');
  api('POST', 'projects/1/issues', { title: 'Check the header' });
  await expect(page.getByTestId('issue-WEB-8')).toContainText('Check the header', { timeout: 2500 });
});


test('021 › Save the person’s text over an acknowledged agent change', async ({ page }) => {
  const api = await open(page, 'page-stale');
  const body = await page.getByTestId('page-body').inputValue();
  expect(body).toContain('One more line, typed just now.');
  api.afterSteps();
  await expect(page.getByText(/An agent changed this page/)).toBeVisible();
  await page.getByTestId('page-done').click();
  await expect.poll(() => api('GET', 'workspace').pages.find(p => p.id === 4)).toMatchObject({ body, revision: 3 });
  await expect(page.getByTestId('page-edit')).toBeVisible();
});


test('022 › Read an issue beside the list on a tablet', async ({ page }) => {
  await open(page, 'issues');
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.getByTestId('issue-WEB-2').click();
  await expect(page.getByTestId('issue-title')).toHaveValue('Write the pricing copy');
  await expect(page.getByTestId('issue-WEB-1')).toBeInViewport();
});
