import { expect, test } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { containersApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function open(page, id, intercept) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error('Unknown Containers screen ' + id);
  const api = containersApi(new URLSearchParams(screen.web?.query).get('scenario') ?? '');
  await openScreen(page, screen, { api: intercept ? intercept(api) : api });
  return api;
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const confirm = page => page.getByTestId('confirm');

test('Browse containers › number suffixes sort naturally', async ({ page }) => {
  await open(page, 'list');
  await expect(page.locator('[data-testid="container-9"], [data-testid="container-10"]')).toHaveText([/web-2/, /web-10/]);
});

test('Find a container › clearing a name filter restores only stack members', async ({ page }) => {
  await open(page, 'stack');
  const search = page.getByRole('textbox', { name: 'Search' });
  await search.fill('WEB');
  await expect(page.getByTestId('container-6')).toBeVisible();
  await expect(page.getByTestId('container-5')).toHaveCount(0);
  await search.fill('');
  await expect(page.getByTestId('container-5')).toBeVisible();
  await expect(page.getByTestId('container-1')).toHaveCount(0);
});

test.describe('Read logs', () => {
  test('show only the newest 200 lines', async ({ page }) => {
    const lines = Array.from({ length: 201 }, (_, i) => 'line ' + i);
    await open(page, 'logs', api => (method, path, body) =>
      path.endsWith('/logs') ? { lines } : api(method, path, body));
    await expect(page.getByTestId('text').locator('pre')).toHaveText(lines.slice(1).join('\n'));
  });

  test('retain the final error after exit', async ({ page }) => {
    await open(page, 'logs-stopped');
    await expect(page.getByTestId('text')).toContainText('redis-dev is stopped');
    await expect(page.getByTestId('text').locator('pre')).toContainText('No such file or directory');
  });

  test('follow new output from a running container', async ({ page }) => {
    let line = 'first entry';
    await open(page, 'logs', api => (method, path, body) =>
      path.endsWith('/logs') ? { lines: [line] } : api(method, path, body));
    const output = page.getByTestId('text').locator('pre');
    await expect(output).toHaveText(line);
    line = 'next entry';
    test.fail(true, '#28 Open logs are fetched once and never polled.');
    await expect(output).toHaveText(line, { timeout: 2500 });
  });
});

test('Inspect a container › reveal and hide environment values', async ({ page }) => {
  await open(page, 'container');
  const secret = page.getByText('s3cret-pa55', { exact: true });
  await expect(secret).toHaveCount(0);
  await button(page, 'Show Values').click();
  await expect(secret).toBeVisible();
  await button(page, 'Hide Values').click();
  await expect(secret).toHaveCount(0);
});

test('Start, stop and restart a container › restart targets only this database', async ({ page }) => {
  const api = await open(page, 'container');
  const request = page.waitForRequest(r => r.method() === 'POST' && r.url().endsWith('/containers/5/restart'));
  await button(page, 'Restart').click();
  await request;
  await expect.poll(() => api('GET', 'workspace/containers/5').container.status).toBe('Up less than a second');
  expect(api('GET', 'workspace/containers/6').container.status).toBe('Up 3 hours');
});

test('Manage a stack › keep the dependency running after a partial failure', async ({ page }) => {
  await open(page, 'stack-failure');
  await expect(page.getByText(/Bind for 0.0.0.0:80 failed/).first()).toBeVisible();
  await button(page, 'OK').click();
  await expect(page.getByTestId('container-1')).toContainText('Exited');
  await expect(page.getByTestId('container-2')).toContainText('Up less than a second');
});

test('Manage a stack › return to all containers after deleting the stack but keeping its data', async ({ page }) => {
  const api = await open(page, 'stack-remove');
  await expect(page.getByText(/Its volumes stay/).first()).toBeVisible();
  await button(page, 'Remove Stack').click();
  await expect(page.getByTestId('container-1')).toBeVisible();
  await expect(page.getByTestId('container-5')).toHaveCount(0);
  await expect(page.getByTestId('container-6')).toHaveCount(0);
  expect(api('GET', 'workspace/networks').networks.some(n => n.name === 'notes_default')).toBe(false);
  expect(api('GET', 'workspace/volumes').volumes.find(v => v.name === 'notes-data')).toMatchObject({ containers: [] });
});

test.describe('Create a container', () => {
  test('open the newly started container with just an image', async ({ page }) => {
    const api = await open(page, 'new');
    await page.getByTestId('image').fill('redis:7.4');
    await confirm(page).click();
    await expect(button(page, 'Stop')).toBeVisible();
    const created = api('GET', 'workspace/containers').containers.find(c => c.name.startsWith('generated-'));
    expect(created).toMatchObject({ image: 'redis:7.4', state: 'running' });
    await expect(page.getByText(created.name, { exact: true }).last()).toBeVisible();
  });

  test('a refused name keeps both fields', async ({ page }) => {
    await open(page, 'create-failure');
    await button(page, 'OK').click();
    await expect(page.getByTestId('name')).toHaveValue('web');
    await expect(page.getByTestId('image')).toHaveValue('nginx:1.27');
  });
});

test('Edit a container › recreate with the new command and keep stack membership', async ({ page }) => {
  const api = await open(page, 'edit-recreate');
  const database = () => api('GET', 'workspace/containers').containers.filter(c => c.name === 'notes-db');
  expect(database().map(c => c.id)).toEqual(['5']);
  await button(page, 'Recreate').click();
  await expect(page.getByText('postgres -c max_connections=200', { exact: true })).toBeVisible();
  expect(database()).toEqual([expect.objectContaining({ id: expect.not.stringMatching(/^5$/), state: 'running',
    labels: { 'com.docker.compose.project': 'notes' } })]);
});

test('Duplicate a container › clear published ports and leave the original running', async ({ page }) => {
  const api = await open(page, 'duplicate');
  await expect(page.getByTestId('name')).toHaveValue('notes-web-copy');
  await expect(page.getByTestId('port-0-host')).toHaveValue('');
  await expect(page.getByTestId('port-0-container')).toHaveValue('80');
  await confirm(page).click();
  const copy = () => api('GET', 'workspace/containers').containers.find(c => c.name === 'notes-web-copy');
  await expect.poll(copy).toMatchObject({ state: 'created', ports: [{ private_port: 80, public_port: undefined }] });
  expect(copy().labels).toEqual({});
  await expect(button(page, 'Restart')).toBeDisabled();
  expect(api('GET', 'workspace/containers/6').container).toMatchObject({ state: 'running', ports: [{ public_port: 8080 }] });
});

test.describe("Validate the container's settings", () => {
  test('require an image, cap it at 512 characters and reject duplicate names', async ({ page }) => {
    await open(page, 'new');
    await expect(confirm(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('image').fill('a'.repeat(513));
    await expect(confirm(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('image').fill('a'.repeat(512));
    await expect(confirm(page)).not.toHaveAttribute('disabled', '');
    await page.getByTestId('name').fill('notes-db');
    await expect(confirm(page)).toHaveAttribute('disabled', '');
  });

  test('distinguish repeated ports from out-of-range numbers', async ({ page }) => {
    await open(page, 'new-invalid');
    await expect(page.getByText(/Port 2 of 3: host port 5432/)).toBeVisible();
    await expect(page.getByText(/Port 3 of 3: the container port/)).toBeVisible();
    await page.getByTestId('name').fill('fresh-db');
    await page.getByTestId('port-1-host').fill('1');
    await page.getByTestId('port-2-container').fill('0');
    await expect(confirm(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('port-2-container').fill('65535');
    await expect(confirm(page)).not.toHaveAttribute('disabled', '');
  });
});

for (const volumes of [false, true]) {
  test('Remove a container › ' + (volumes ? 'explicitly request anonymous volume removal' : 'keep anonymous volumes by default'), async ({ page }) => {
    const api = await open(page, 'remove');
    await expect(page.getByText(/Compose makes it again/).first()).toBeVisible();
    const request = page.waitForRequest(r => r.method() === 'DELETE');
    await button(page, volumes ? 'Stop and Remove with Volumes' : 'Stop and Remove').click();
    const url = new URL((await request).url());
    expect(url.pathname).toMatch(/\/containers\/5$/);
    expect(url.search).toBe(volumes ? '?volumes=1' : '');
    await expect.poll(() => api('GET', 'workspace/containers').containers.some(c => c.name === 'notes-db')).toBe(false);
  });
}

test('Browse and pull images › block invalid references and repeated pulls', async ({ page }) => {
  const api = await open(page, 'pull-invalid');
  await expect(confirm(page)).toHaveAttribute('disabled', '');
  await page.getByTestId('image').fill('postgres:17.2');
  await confirm(page).click();
  await expect.poll(() => api('GET', 'workspace/images').pulls).toEqual([{ reference: 'postgres:17.2', progress: 0.42 }]);
  await page.getByTestId('add').click();
  await page.getByTestId('image').fill('postgres:17.2');
  await expect(confirm(page)).toHaveAttribute('disabled', '');
});

test('Remove and prune images › name the stopped consumer before removal', async ({ page }) => {
  const api = await open(page, 'image-remove');
  await expect(page.getByText(/Stopped containers use it: redis-dev/).first()).toBeVisible();
  await button(page, 'Remove Anyway').click();
  await expect.poll(() => api('GET', 'workspace/images').images.some(i => i.name === 'redis:7.4')).toBe(false);
  await expect(page.getByTestId('image-8')).toHaveCount(0);
  await expect(page.getByTestId('image-7')).toBeVisible();
});

test.describe('Build images from recipes', () => {
  test('preserve multiline changes when cancelling discard', async ({ page }) => {
    await open(page, 'recipe-discard');
    await button(page, 'Keep Editing').click();
    await expect(page.getByTestId('dockerfile')).toHaveValue(/\nUSER node$/);
  });

  test('reject duplicate names and blank Dockerfiles before saving a new recipe', async ({ page }) => {
    const api = await open(page, 'recipe-duplicate');
    await expect(confirm(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('dockerfile').fill('  ');
    await page.getByTestId('image-name').fill('example:dev');
    await expect(confirm(page)).toHaveAttribute('disabled', '');
    await page.getByTestId('dockerfile').fill('FROM scratch');
    await confirm(page).click();
    await expect.poll(() => api('GET', 'recipes').recipes.find(r => r.name === 'example:dev')).toMatchObject({ dockerfile: 'FROM scratch' });
    await expect(page.getByText('FROM scratch', { exact: true }).last()).toBeVisible();
  });
});

test('Manage volumes › let Docker supply a name', async ({ page }) => {
  const api = await open(page, 'new-volume');
  await confirm(page).click();
  await expect(page.getByText('Made up by Docker', { exact: true })).toBeVisible();
  expect(api('GET', 'workspace/volumes').volumes.at(-1)).toMatchObject({ driver: 'local', anonymous: true });
});

test('Manage networks › require a subnet for a gateway and accept a matching pair', async ({ page }) => {
  const api = await open(page, 'new-network-gateway');
  await page.getByTestId('name').fill('isolated');
  await expect(confirm(page)).toHaveAttribute('disabled', '');
  await page.getByTestId('subnet').fill('');
  await expect(page.getByText('A gateway needs a subnet.')).toBeVisible();
  await page.getByTestId('subnet').fill('10.30.0.0/16');
  await confirm(page).click();
  await expect.poll(() => api('GET', 'workspace/networks').networks.find(n => n.name === 'isolated'))
    .toMatchObject({ gateway: '10.30.0.1', subnet: '10.30.0.0/16' });
  await expect(page.getByText('10.30.0.1', { exact: true })).toBeVisible();
});

test('Recover when Docker is unreachable › retry when Docker returns', async ({ page }) => {
  let reachable = false;
  const restored = containersApi();
  await open(page, 'unreachable', api => (...args) => (reachable ? restored : api)(...args));
  reachable = true;
  await button(page, 'Try Again').click();
  await expect(page.getByTestId('container-5')).toBeVisible();
});

test('Choose another Docker › remember an SSH address on reopening', async ({ page }) => {
  const api = await open(page, 'connect-invalid');
  await expect(confirm(page)).toHaveAttribute('disabled', '');
  await page.getByTestId('address').fill('ssh://build-box');
  await confirm(page).click();
  await expect.poll(() => api('GET', 'workspace/docker').docker.address).toBe('ssh://build-box');
  await page.reload();
  await button(page, 'Docker').click();
  await expect(page.getByText('Docker 27.4.1 on ssh://build-box')).toBeVisible();
});

test('Stay current with Docker › an external stop appears on the open card', async ({ page }) => {
  const api = await open(page, 'container');
  await expect(button(page, 'Stop')).toBeVisible();
  api('POST', 'workspace/containers/5/stop');
  await expect(button(page, 'Start')).toBeVisible({ timeout: 8000 });
  await expect(button(page, 'Restart')).toBeDisabled();
  await expect(page.getByText('Healthy', { exact: true })).toBeVisible();
});

test('Cancel a pull or a build › cancellation leaves the previous successful build intact', async ({ page }) => {
  const api = await open(page, 'recipe-building');
  expect(api('GET', 'recipes/2').building).toBe(true);
  await button(page, 'Cancel').click();
  await expect.poll(() => api('GET', 'recipes/2')).toMatchObject({ building: false, cancelled: true, last: { result: 'succeeded' } });
});

test('Use Containers on a NeoCloud node › do not request unshared resources', async ({ page }) => {
  const paths = [];
  await open(page, 'limited-images', api => (method, path, body) => {
    paths.push(path);
    return api(method, path, body);
  });
  await expect(page.getByText('Images Aren’t Shared', { exact: true })).toBeVisible();
  expect(paths).toContain('workspace/containers');
  expect(paths.filter(p => /^workspace\/(images|volumes|networks)/.test(p))).toEqual([]);
});
