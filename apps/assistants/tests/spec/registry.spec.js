import { test, expect } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { assistantsApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
const fail = error => ({ status: 503, body: { error } });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, name) => page.getByTestId('field-' + name).locator('input');
const done = page => page.getByTestId('editor-done');

async function open(page, id, override, url) {
  const screen = screens.find(screen => screen.id === id);
  if (!screen) throw new Error('Unknown Assistants screen ' + id);
  const registry = assistantsApi();
  const api = (method, path, body) => override?.(method, path, body) ?? registry(method, path, body);
  await openScreen(page, screen, { api, url });
  return () => registry('GET', 'agents').agents;
}

test.describe('Browse assistants', () => {
  test('Retry after the first read fails', async ({ page }) => {
    let first = true;
    await open(page, 'list', (method, path) => {
      if (path === 'agents' && first) {
        first = false;
        return fail('Unavailable');
      }
    });
    await button(page, 'Try Again').click();
    await expect(page.getByTestId('assistant-2')).toBeVisible();
    await expect(button(page, 'Try Again')).toHaveCount(0);
  });

  test('Distinguish an empty registry from an unavailable one', async ({ page }) => {
    await open(page, 'list', (_, path) => path === 'agents' ? { agents: [] } : undefined);
    await expect(page.getByText('No Assistants', { exact: true })).toBeVisible();
    await expect(page.getByTestId('new-assistant')).toBeVisible();
  });

  test('Open a linked card from Chats', async ({ page }) => {
    await open(page, 'list', undefined, '/?assistant=5');
    await expect(page.getByTestId('card')).toContainText('sysadmin-acp');
  });

  test('An unknown linked assistant leaves the list usable', async ({ page }) => {
    await open(page, 'list', undefined, '/?assistant=999');
    await page.getByTestId('assistant-2').click();
    await expect(page.getByTestId('card')).toContainText('build.example.com');
  });
});

test.describe('Inspect a registration', () => {
  for (const [title, response, detail] of [
    ['Ready', undefined, 'Registration checked.'],
    ['Not Ready', { ok: false, problems: ['Missing image'], notes: ['Pull it first'] }, 'Missing image'],
    ['Couldn’t Check', fail('Check unavailable'), 'Check unavailable'],
  ]) {
    test('Check reports ' + title, async ({ page }) => {
      await open(page, 'card', (_, path) => path === 'agents/5/check' ? response : undefined);
      await button(page, 'check').click();
      const alert = page.locator('nc-alert-controller');
      await expect(alert.getByText(title, { exact: true })).toBeVisible();
      await expect(alert.getByText(detail, { exact: false })).toBeVisible();
      await expect(button(page, 'OK')).toBeVisible();
    });
  }

  test('Reload logs after a failed request', async ({ page }) => {
    let reads = 0;
    await open(page, 'logs', (_, path) => path === 'agents/5/logs' && ++reads === 1 ? fail('Log unavailable') : undefined);
    await expect(page.getByText('Log unavailable')).toBeVisible();
    await button(page, 'Reload').click();
    await expect(page.getByTestId('logs').locator('pre')).toContainText('starting sysadmin-acp');
  });

  test('Show why there are no lines', async ({ page }) => {
    await open(page, 'logs', (_, path) => path === 'agents/5/logs' ? { lines: [], note: 'No recent chat' } : undefined);
    await expect(page.getByText('No recent chat')).toBeVisible();
  });

  test('Remote assistants cannot message or open logs', async ({ page }) => {
    await open(page, 'card-remote');
    for (const name of ['message', 'logs']) {
      await expect(button(page, name)).toBeVisible();
      await expect(button(page, name)).toBeDisabled();
    }
    await expect(button(page, 'check')).toBeEnabled();
  });

  test('Pass the selected assistant to Chats', async ({ page }) => {
    await page.route('**/chats/?to=*', route => route.fulfill({ body: 'Chats' }));
    await open(page, 'card');
    await button(page, 'message').click();
    await expect(page).toHaveURL(/\/chats\/\?to=5$/);
  });

  test('Share references while withholding variable values', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: async data => { window.shared = data; } });
    });
    await open(page, 'card');
    await button(page, 'share').click();
    const { text } = await page.evaluate(() => window.shared);
    expect(JSON.parse(text).env).toEqual([
      { name: 'GITHUB_DEPLOY_TOKEN', secret: { service: 'github', account: 'deploy-token' } },
      { name: 'GITLAB_HOST', value: '(not shared)' },
    ]);
    expect(text).not.toContain('gitlab.example.com');
  });
});

test.describe('Register an assistant', () => {
  test('Require an image and command before creating a container', async ({ page }) => {
    const agents = await open(page, 'new');
    await field(page, 'name').fill('  Orchid  ');
    await expect(done(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('field-image').locator('button').click();
    await page.getByText('sysadmin:latest', { exact: true }).click();
    await expect(done(page)).toHaveAttribute('disabled', '');
    await field(page, 'command').fill('orchid-acp');
    await done(page).click();
    await expect(page.getByTestId('card')).toContainText('orchid-acp');
    expect(agents().filter(a => a.name === 'Orchid')).toEqual([expect.objectContaining({
      kind: 'container', image: 'sysadmin:latest', command: 'orchid-acp', folder: '/',
    })]);
  });

  test('Validate a WebSocket address and open the new remote card', async ({ page }) => {
    const agents = await open(page, 'lists');
    await page.getByTestId('scope-remote').click();
    await page.getByTestId('new-assistant').click();
    await field(page, 'name').fill('Orchid');
    await field(page, 'endpoint').fill('https://orchid.example/acp');
    await expect(done(page)).toHaveAttribute('disabled', '');
    await field(page, 'endpoint').fill('wss://orchid.example/acp');
    await done(page).click();
    await expect(page.getByTestId('card')).toContainText('wss://orchid.example/acp');
    expect(agents().find(a => a.name === 'Orchid')).toMatchObject({ kind: 'remote', endpoint: 'wss://orchid.example/acp' });
  });

  test('Discard an unfinished registration', async ({ page }) => {
    const agents = await open(page, 'new');
    const before = agents();
    await field(page, 'name').fill('Orchid');
    await page.getByTestId('editor-cancel').click();
    await button(page, 'Discard Changes').click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    await page.getByTestId('new-assistant').click();
    await expect(field(page, 'name')).toHaveValue('');
    expect(agents()).toEqual(before);
  });

  test('Keep editing a draft without writing it', async ({ page }) => {
    const agents = await open(page, 'new');
    const before = agents();
    await field(page, 'name').fill('Orchid');
    await page.getByTestId('editor-cancel').click();
    await button(page, 'Keep Editing').click();
    await expect(field(page, 'name')).toHaveValue('Orchid');
    expect(agents()).toEqual(before);
  });
});

test.describe('Maintain registrations', () => {
  test('Add a Keychain reference and a skill by name', async ({ page }) => {
    const agents = await open(page, 'edit');
    const before = agents().find(a => a.id === 5);
    const editor = page.getByTestId('editor');
    await editor.getByText('add secret', { exact: true }).click();
    await page.getByText('anthropic · api-key', { exact: true }).click();
    await editor.getByText('add skill', { exact: true }).click();
    await page.getByText('release-notes', { exact: true }).click();
    await done(page).click();
    await expect(editor).toHaveCount(0);
    expect(agents().find(a => a.id === 5)).toMatchObject({
      env: [...before.env, { name: 'ANTHROPIC_API_KEY', secret: { service: 'anthropic', account: 'api-key' } }],
      skills: [...before.skills, 'release-notes'],
    });
  });

  test('Reject a non-image without changing the registration', async ({ page }) => {
    const agents = await open(page, 'edit');
    const before = agents();
    await page.locator('input[type=file]').setInputFiles({
      name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid'),
    });
    await expect(page.getByText('Choose a picture.')).toBeVisible();
    await expect(done(page)).toHaveAttribute('disabled', '');
    expect(agents()).toEqual(before);
  });

  test('Save and remove a locally selected photo', async ({ page }) => {
    const agents = await open(page, 'edit');
    const png = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
    await page.locator('input[type=file]').setInputFiles({
      name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
    });
    await expect(button(page, 'Remove Photo')).toBeVisible();
    await done(page).click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    expect(agents().find(a => a.id === 5).picture).toMatch(/^data:image\/jpeg;base64,/);
    await page.getByTestId('edit').click();
    await button(page, 'Remove Photo').click();
    await done(page).click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    expect(agents().find(a => a.id === 5).picture).toBe('');
  });

  test('Keep variable values containing equals and preserve unrelated settings', async ({ page }) => {
    const agents = await open(page, 'edit');
    const before = agents().find(a => a.id === 5);
    const variable = page.getByPlaceholder('NAME=value');
    await variable.fill('2BAD=test');
    await expect(done(page)).toHaveAttribute('disabled', '');
    await variable.fill('OPTION=a=b');
    await done(page).click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    expect(agents().find(a => a.id === 5)).toEqual({ ...before, picture: '',
      env: [before.env[0], { name: 'OPTION', value: 'a=b' }] });
    await page.reload();
    await page.getByTestId('assistant-5').click();
    await expect(page.getByTestId('card')).toContainText('a=b');
  });

  test('Keep a refused edit for retry', async ({ page }) => {
    let attempts = 0;
    const agents = await open(page, 'edit', (method, path) =>
      method === 'PUT' && path === 'agents/5' && ++attempts === 1 ? fail('Registry busy') : undefined);
    await field(page, 'name').fill('Renamed');
    await done(page).click();
    await expect(page.getByText('Registry busy')).toBeVisible();
    await expect(field(page, 'name')).toHaveValue('Renamed');
    expect(agents().find(a => a.id === 5).name).toBe('Infra Sysadmin');
    await done(page).click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    await expect(page.getByTestId('card')).toContainText('Renamed');
    expect(agents().find(a => a.id === 5).name).toBe('Renamed');
  });

  test('Delete only the selected assistant and verify after reload', async ({ page }) => {
    const agents = await open(page, 'edit');
    const remaining = agents().filter(a => a.id !== 5);
    await page.getByTestId('delete-assistant').click();
    await button(page, 'Delete Assistant').last().click();
    await expect(page.getByTestId('editor')).toHaveCount(0);
    expect(agents()).toEqual(remaining);
    await page.reload();
    await expect(page.getByTestId('assistant-2')).toBeVisible();
    await expect(page.getByText('Infra Sysadmin')).toHaveCount(0);
  });

  test('Explain a refused delete without losing the registration', async ({ page }) => {
    const agents = await open(page, 'edit', (method, path) =>
      method === 'DELETE' && path === 'agents/5' ? fail('Registry busy') : undefined);
    const before = agents();
    await page.getByTestId('delete-assistant').click();
    await button(page, 'Delete Assistant').last().click();
    await expect(page.getByText('Registry busy')).toBeVisible();
    await button(page, 'OK').click();
    await expect(field(page, 'name')).toHaveValue('Infra Sysadmin');
    expect(agents()).toEqual(before);
  });
});
