import { test, expect } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { prepareTerminal } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
const output = page => page.getByLabel('Terminal output', { exact: true });
const terminal = page => page.getByTestId('terminal');
const button = (page, name) => page.getByRole('button', { name, exact: true });

// Observe the actual bytes and grid sent by the web app. Every request stays inside this test.
async function open(page, id, { clipboard, intercept } = {}) {
  const screen = screens.find(item => item.id === id);
  if (!screen) throw new Error('Unknown Terminal screen ' + id);
  const api = await prepareTerminal(page, screen, { clipboard });
  const host = { starts: 0, closed: [], inputPaths: new Set(), sizes: [], input: '' };
  await openScreen(page, screen, { api: async (method, path, body) => {
    const answer = (await intercept?.(method, path, body)) ?? api(method, path, body);
    if (answer?.status >= 400) return answer;
    if (method === 'POST' && path === 'session') host.starts++;
    if (method === 'DELETE') host.closed.push(path);
    if (path.endsWith('/resize')) host.sizes.push(body);
    if (path.endsWith('/input')) {
      host.inputPaths.add(path);
      host.input += Buffer.from(body.data, 'base64').toString();
    }
    return answer;
  } });
  return host;
}

test('004 › rotating changes the reported grid in both directions', async ({ page }) => {
  const host = await open(page, 'session');
  const portrait = host.sizes.at(-1);
  await page.setViewportSize({ width: 700, height: 360 });
  await expect.poll(() => host.sizes.at(-1).cols).toBeGreaterThan(portrait.cols);
  expect(host.sizes.at(-1).rows).toBeLessThan(portrait.rows);
});

test('007 › keys during startup reach the first shell in order', async ({ page }) => {
  let release;
  const starting = new Promise(resolve => { release = resolve; });
  const host = await open(page, 'fresh', { intercept: (method, path) =>
    path === 'session' && method === 'POST' ? starting : undefined });
  await page.keyboard.type('early');
  expect(host.input).toBe('');
  release();
  await expect.poll(() => host.input).toBe('early');
  await expect(output(page)).toContainText('early');
  expect(host.starts).toBe(1);
});

test('007 › reconnect sends held keys and a wider grid without starting over', async ({ page }) => {
  let offline = false;
  const host = await open(page, 'session', { intercept: (_method, path) =>
    offline && path.startsWith('session/sample-1/') ? { status: 503, body: { error: 'Offline' } } : undefined });
  const first = host.sizes.at(-1);
  await terminal(page).click();
  offline = true;
  await expect(page.getByText(/host isn’t answering/)).toBeVisible();
  await page.keyboard.type('ab');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Control+c');
  await page.setViewportSize({ width: 520, height: 700 });
  await page.keyboard.type('back');
  expect(host.input).toBe('');
  expect(host.sizes.every(size => size.cols <= first.cols)).toBe(true);
  const acceptedBeforeRecovery = host.sizes.length;
  offline = false;
  await expect.poll(() => host.input).toBe('ab\x7f\x03back');
  expect([...host.inputPaths]).toEqual(['session/sample-1/input']);
  await expect.poll(() => host.sizes.slice(acceptedBeforeRecovery).some(size => size.cols > first.cols)).toBe(true);
  await expect(output(page)).toContainText('back');
  expect(host.starts).toBe(0);
});

test('007 › the connection warning remains readable above the touch keyboard', async ({ page }) => {
  let offline = false;
  let refused = 0;
  await open(page, 'fresh', { intercept: (_method, path) => {
    if (offline && path.endsWith('/output')) {
      refused++;
      return { status: 503, body: { error: 'Offline' } };
    }
  } });
  await expect(button(page, 'Control')).toBeVisible();
  offline = true;
  await expect.poll(() => refused).toBeGreaterThan(1);
  test.fail(true, '#28 Terminal hides the outage message while the touch key bar is visible.');
  await expect(page.getByText(/host isn’t answering/)).toBeVisible();
});

test('008 › leaving closes both running sessions', async ({ page }) => {
  const host = await open(page, 'session');
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide')));
  await expect.poll(() => host.closed).toEqual(expect.arrayContaining(['session/sample-1', 'session/sample-2']));
});

test('009 › reload opens one clean shell', async ({ page }) => {
  const host = await open(page, 'fresh');
  await page.keyboard.type('before');
  await expect(output(page)).toContainText('before');
  await page.reload();
  await expect(output(page)).toContainText('neocloud@vos-dev');
  await expect(output(page)).not.toContainText('before');
  expect(host.starts).toBe(2);
  await terminal(page).click();
  await page.keyboard.type('after');
  await expect(output(page)).toContainText('after');
});

test('010 › a single line goes straight to the shell', async ({ page }) => {
  const host = await open(page, 'session', { clipboard: 'one line' });
  await page.getByTestId('more').click();
  await page.getByRole('menuitem', { name: 'Paste', exact: true }).click();
  await expect.poll(() => host.input).toBe('one line');
  await expect(output(page)).toContainText('one line');
});

test('010 › copy selected output with the hardware shortcut', async ({ page }) => {
  const host = await open(page, 'session');
  await expect(output(page)).toContainText('neocloud@vos-dev');
  // Select the word "notes" at the end of the first prompt.
  const box = await terminal(page).locator('.xterm-screen').boundingBox();
  const { cols, rows } = host.sizes.at(-1);
  await page.mouse.dblclick(box.x + 24 * box.width / cols, box.y + box.height / rows / 2);
  await page.keyboard.press('Meta+c');
  await expect.poll(() => page.evaluate(() => window.copied)).toBe('notes');
});

test('011 › all seven keys fit at 320 points and Control applies once', async ({ page }) => {
  const host = await open(page, 'fresh');
  await page.setViewportSize({ width: 320, height: 680 });
  for (const name of ['Escape', 'Tab', 'Up Arrow', 'Down Arrow', 'Left Arrow', 'Right Arrow', 'Control']) {
    await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    await button(page, name).click();
  }
  await expect(button(page, 'Control')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.type('cc');
  await expect.poll(() => host.input).toBe('\x1b\t\x1b[A\x1b[B\x1b[D\x1b[C\x03c');
  await expect(button(page, 'Control')).toHaveAttribute('aria-pressed', 'false');
});

test('012 › larger browser text leaves fewer rows and columns after fitting', async ({ page }) => {
  const host = await open(page, 'session');
  const first = host.sizes.at(-1);
  // Model a larger browser medium font and trigger a fit with one extra pixel of room.
  await page.addStyleTag({ content: 'body > i { font-size: 24px !important }' });
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: width + 1, height });
  await expect.poll(() => host.sizes.at(-1).cols).toBeLessThan(first.cols);
  expect(host.sizes.at(-1).rows).toBeLessThan(first.rows);
});

test('014 › Session Info reports the running environment and actual grid', async ({ page }) => {
  const host = await open(page, 'info');
  const { cols, rows } = host.sizes.at(-1);
  for (const [label, value] of Object.entries({
    Shell: '/bin/bash', 'Started In': '/var/lib/neocloud', 'Terminal Type': 'xterm-256color',
    Size: cols + ' columns, ' + rows + ' rows', Scrollback: '5,000 lines', Status: 'Running',
  })) {
    const row = page.locator('nc-row:not([data-session])').filter({ hasText: label });
    await expect(row).toBeVisible();
    await expect(row).toHaveJSProperty('value', value);
  }
});

test('015 › interrupt and switch sessions during continuous output', async ({ page }) => {
  let next = 0;
  const chunk = Buffer.from('streaming output\r\n'.repeat(500));
  const host = await open(page, 'session', { intercept: (_method, path) => {
    if (path !== 'session/sample-1/output') return;
    next += chunk.length;
    return { data: chunk.toString('base64'), next, truncated: false, state: 'running', exit: null };
  } });
  await expect(output(page)).toContainText('streaming output');
  await terminal(page).click();
  const before = next;
  await page.keyboard.press('Control+c');
  await expect.poll(() => host.input).toBe('\x03');
  await expect.poll(() => next).toBeGreaterThan(before);
  await button(page, 'Sessions').click();
  await page.getByTestId('session-2').click();
  await expect(output(page)).toContainText('keychain: token renewed');
});

test('016 › cancelling a keyboard close keeps the original shell writable', async ({ page }) => {
  const host = await open(page, 'session');
  await terminal(page).click();
  await page.keyboard.press('Meta+w');
  await expect(page.getByText('The shell and whatever it is running will stop.')).toBeVisible();
  await page.getByText('Cancel', { exact: true }).click();
  await terminal(page).click();
  await page.keyboard.type('still here');
  await expect(output(page)).toContainText('still here');
  expect(host.closed).toEqual([]);
  expect(host.starts).toBe(0);
});

test('017 › mixed line endings ask once and deliver every line after confirmation', async ({ page }) => {
  const host = await open(page, 'session', { clipboard: 'one\r\ntwo\rthree\n' });
  await page.getByTestId('more').click();
  await page.getByRole('menuitem', { name: 'Paste', exact: true }).click();
  await expect(page.getByText('Paste 3 lines?', { exact: true })).toBeVisible();
  await expect(page.getByText('The shell runs each line as soon as it arrives.')).toBeVisible();
  expect(host.input).toBe('');
  await button(page, 'Paste').click();
  await expect.poll(() => host.input).toBe('one\rtwo\rthree\r');
});

test('020 › full screen gives the shell more columns and restores the list', async ({ page }) => {
  const host = await open(page, 'session');
  await page.setViewportSize({ width: 1080, height: 810 });
  const list = page.getByTestId('session-2');
  await expect(list).toBeInViewport();
  await expect.poll(() => host.sizes.at(-1).cols).toBeGreaterThan(60);
  const split = host.sizes.at(-1);
  await page.getByTestId('expand').click();
  await expect(list).not.toBeInViewport();
  await expect.poll(() => host.sizes.at(-1).cols).toBeGreaterThan(split.cols);
  await page.getByTestId('expand').click();
  await expect(list).toBeInViewport();
  await expect.poll(() => host.sizes.at(-1)).toEqual(split);
});
