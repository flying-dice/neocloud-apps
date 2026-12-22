import { expect, test } from '@playwright/test';
import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { servicesApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function open(page, id = 'list', intercept = api => api) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error('Unknown Services screen ' + id);
  const api = servicesApi(prototypeNow(screen), screen.web?.fixture);
  await openScreen(page, screen, { api: intercept(api) });
  return label => api.snapshot().find(s => s.unit === label + '.service');
}
const rows = page => page.locator('[data-testid^="service-"]');
const search = page => page.getByRole('textbox', { name: 'Search' });
const field = (page, key) => page.getByTestId('field-' + key).getByRole('textbox');
const description = page => page.getByTestId('description').getByRole('textbox');
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function reconnect(page) {
  const read = page.waitForResponse(r => r.url().endsWith('/api/services'));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await read;
}
async function draft(page) {
  await field(page, 'name').fill('mailer');
  await field(page, 'program').fill('/opt/mail');
}

test.describe('Browse services', () => {
  test('natural order includes unreadable units and their reason', async ({ page }) => {
    await open(page);
    await expect(rows(page)).toHaveCount(13);
    await expect(rows(page).nth(11)).toHaveAttribute('data-testid', 'service-worker2');
    await expect(rows(page).last()).toHaveAttribute('data-testid', 'service-worker10');
    await expect(page.getByTestId('service-unreadable-unit')).toContainText('Unknown · Couldn’t read this unit: permission denied');
  });
});

test.describe('Narrow the list by state', () => {
  for (const [filter, count] of Object.entries({ running: 6, stopped: 3, failed: 1, auto: 9, all: 13 })) {
    test(filter + ' lists the matching services', async ({ page }) => {
      await open(page, 'filters');
      const choice = page.getByTestId('filter-' + filter);
      await expect(choice).toHaveJSProperty('value', String(count));
      await choice.click();
      await expect(rows(page)).toHaveCount(count);
      if (filter === 'running') {
        await expect(page.getByTestId('service-print-spooler')).toHaveCount(0);
        await expect(page.getByTestId('service-redis')).toBeVisible();
      }
      if (filter === 'auto') await expect(page.getByTestId('service-legacy-vpn')).toHaveCount(0);
    });
  }
});

test('Find a service › description search ignores case and whitespace restores the filter', async ({ page }) => {
  await open(page, 'running');
  await search(page).fill('PROXY');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('nginx');
  await search(page).fill('   ');
  await expect(rows(page)).toHaveCount(6);
});

test('Read a service › preserve spaces inside each argument', async ({ page }) => {
  await open(page, 'service-end');
  await expect(page.locator('[aria-label^="Arguments,"]')).toHaveAttribute('aria-label', 'Arguments, -g\ndaemon off;');
});

test.describe('Start, stop and restart a service', () => {
  for (const [name, action, detail] of [['redis','stop','Stopped just now'], ['print-spooler','stop','Stopped just now'],
    ['cron-reports','start','Up a few seconds'], ['nginx','restart','Restarted just now']]) {
    test(action + ' ' + name + ' exclusively and persist the result', async ({ page }) => {
      const record = await open(page);
      const other = record('worker2');
      await page.getByTestId('service-' + name).click();
      await page.getByTestId(action + '-service').click();
      await expect(page.getByTestId('state')).toContainText('Waiting for the operating system');
      await expect(page.getByTestId('restart-service')).toHaveJSProperty('disabled', true);
      await expect(page.getByTestId('state')).toContainText(detail);
      await reconnect(page);
      expect(record(name).detail).toBe(detail);
      expect(record('worker2')).toEqual(other);
    });
  }
  test('immediate exit explains failure', async ({ page }) => {
    await open(page, 'service-failed');
    await page.getByTestId('start-service').click();
    await expect(page.getByText(/started and then stopped straight away/)).toBeVisible();
    await expect(page.getByTestId('state')).toContainText('Exited with code 1 just now');
  });
});

test.describe("Change a service's settings", () => {
  test('automatic start changes only enabled', async ({ page }) => {
    const record = await open(page, 'service');
    const before = record('nginx');
    await page.getByRole('switch').click();
    await expect.poll(() => record('nginx')).toEqual({ ...before, enabled: 'disabled' });
  });
  test('Always survives the next reading', async ({ page }) => {
    const record = await open(page, 'restart-menu');
    await page.getByRole('menuitemradio', { name: 'Always' }).click();
    await expect.poll(() => record('nginx').restart_policy).toBe('always');
    await reconnect(page);
    await expect(page.getByTestId('restart-policy')).toHaveAttribute('aria-label', 'Restart, Always');
  });
  for (const key of ['Escape', 'Enter']) {
    test(key + ' finishes the description', async ({ page }) => {
      const record = await open(page, 'service');
      const expected = key === 'Escape' ? record('nginx').description : 'New proxy';
      await description(page).fill('New proxy');
      await description(page).press(key);
      await expect(description(page)).toHaveValue(expected);
      await expect.poll(() => record('nginx').description).toBe(expected);
    });
  }
  test('retain overlong text for correction', async ({ page }) => {
    const record = await open(page, 'service');
    await description(page).fill('x'.repeat(1001));
    await description(page).press('Enter');
    await expect(page.getByText('Check the Details')).toBeVisible();
    await expect(description(page)).toHaveValue('x'.repeat(1001));
    expect(record('nginx').description).toBe('Web server and reverse proxy');
  });
});

test.describe('Register a service', () => {
  for (const [key, value, message] of [
    ['name', 'NGINX', 'A service called “NGINX” is there already.'],
    ['name', 'a'.repeat(201), 'Use 200 characters or fewer.'],
    ['program', 'mail', 'Use the program’s full path, like /usr/local/bin/sync.'],
    ['program', '/' + 'a'.repeat(4000), 'Use 4000 characters or fewer.'],
    ['description', 'a'.repeat(1001), 'Use 1000 characters or fewer.'],
    ['workingDirectory', 'tmp', 'Use a folder’s full path, like /var/lib/sync.'],
    ['environment', 'TOKEN', 'Write each variable as NAME=value, one per line.'],
    ['delay', '86401', 'Use a whole number of seconds from 0 to 86,400.'],
    ['delay', '1.5', 'Use a whole number of seconds from 0 to 86,400.'],
  ]) {
    test(key + ' rejects ' + value.slice(0, 8), async ({ page }) => {
      await open(page, 'register');
      await expect(page.getByTestId('register-add')).toHaveJSProperty('disabled', true);
      await draft(page);
      await field(page, key).fill(value);
      await expect(page.getByText(message, { exact: true })).toBeVisible();
      await expect(page.getByTestId('register-add')).toHaveJSProperty('disabled', true);
    });
  }

  test('unsupported restart delay is omitted from registration', async ({ page }) => {
    let registration;
    await open(page, 'register', api => async (method, path, body) => {
      if (method === 'POST') registration = body;
      const answer = await api(method, path, body);
      if (answer.manager) answer.manager.keeps_delay = false;
      return answer;
    });
    await expect(page.getByTestId('field-delay')).toHaveCount(0);
    await draft(page);
    await page.getByTestId('register-add').click();
    await expect(page.getByTestId('state')).toContainText('Registered just now');
    expect(registration).not.toHaveProperty('restart_delay');
  });

  test('open the stopped service and expose only variable names after refresh', async ({ page }) => {
    const record = await open(page, 'running');
    await search(page).fill('proxy');
    await page.getByTestId('new-service').click();
    await draft(page);
    await field(page, 'arguments').fill('--file\n/opt/mail folder');
    await field(page, 'environment').fill('TOKEN=hidden-value\nZONE=west');
    await field(page, 'delay').fill('86400');
    await page.getByTestId('register-add').click();
    await expect(page.getByTestId('state')).toContainText('Registered just now');
    expect(record('mailer')).toMatchObject({ active: 'inactive', arguments: ['--file', '/opt/mail folder'],
      environment: ['TOKEN','ZONE'], restart_delay: 86400 });
    await reconnect(page);
    await expect(page.locator('[aria-label^="Environment,"]')).toHaveAttribute('aria-label', 'Environment, TOKEN\nZONE');
    await expect(page.getByTestId('service')).not.toContainText('hidden-value');
    await button(page, 'All Services').click();
    await expect(search(page)).toHaveValue('');
    await expect(rows(page)).toHaveCount(14);
  });
});

test('Keep or discard an unfinished registration › keep all fields then discard without adding', async ({ page }) => {
  const record = await open(page, 'register');
  await draft(page);
  await page.getByTestId('register-cancel').click();
  await button(page, 'Keep Editing').click();
  await expect(field(page, 'name')).toHaveValue('mailer');
  await expect(field(page, 'program')).toHaveValue('/opt/mail');
  await page.getByTestId('register-cancel').click();
  await button(page, 'Discard Changes').click();
  await expect(page.getByTestId('register')).toHaveCount(0);
  expect(record('mailer')).toBeUndefined();
});

test.describe('Unregister a service', () => {
  test('confirmed removal changes counts and survives reconnect', async ({ page }) => {
    const record = await open(page, 'unregister');
    await button(page, 'Unregister').click();
    await expect(page.getByTestId('summary')).toHaveText('5 running of 12');
    await reconnect(page);
    expect(record('nginx')).toBeUndefined();
    await expect(page.getByTestId('service-nginx')).toHaveCount(0);
  });
  test('refusal retains the service', async ({ page }) => {
    const record = await open(page, 'unregister', api => (method, ...args) =>
      method === 'DELETE' ? { status: 403, body: {} } : api(method, ...args));
    await button(page, 'Unregister').click();
    await expect(page.getByText('Not Allowed')).toBeVisible();
    await button(page, 'OK').click();
    await expect(page.getByTestId('state')).toContainText('Up 3 days');
    expect(record('nginx').active).toBe('active');
  });
});

test('Understand a refused or failed change › denied registration preserves the draft', async ({ page }) => {
  const record = await open(page, 'register', api => (method, ...args) =>
    method === 'POST' ? { status: 403, body: {} } : api(method, ...args));
  await draft(page);
  await page.getByTestId('register-add').click();
  await expect(page.getByText(/administrator rights.*Nothing was changed/)).toBeVisible();
  await button(page, 'OK').click();
  await expect(field(page, 'name')).toHaveValue('mailer');
  await expect(field(page, 'program')).toHaveValue('/opt/mail');
  expect(record('mailer')).toBeUndefined();
});

test.describe('See changes made elsewhere', () => {
  for (const event of ['poll', 'online']) {
    test(event + ' updates the open service and keeps typing', async ({ page }) => {
      if (event === 'online') await page.addInitScript(() => {
        const interval = window.setInterval;
        window.setInterval = (fn, ms, ...args) => interval(fn, ms === 5000 ? 60000 : ms, ...args);
      });
      const screen = screens.find(s => s.id === 'service');
      const api = servicesApi(prototypeNow(screen));
      await openScreen(page, screen, { api });
      await description(page).fill('Unfinished');
      await api('PATCH', 'services/nginx.service', { active: 'inactive', detail: 'Stopped outside' });
      if (event === 'online') await reconnect(page);
      await expect(page.getByTestId('state')).toContainText('Stopped outside', { timeout: 6000 });
      await expect(description(page)).toHaveValue('Unfinished');
    });
  }
});

test('Recover when nothing loads › a missing manager prevents registration', async ({ page }) => {
  await open(page, 'no-manager');
  await expect(page.getByText(/systemd isn’t booted/)).toBeVisible();
  await expect(page.getByTestId('new-service')).toHaveJSProperty('disabled', true);
  await expect(button(page, 'Try Again')).toHaveCount(0);
});

test('Recover when nothing loads › retry restores the list', async ({ page }) => {
  let failed = true;
  await open(page, 'list', api => (...args) => failed ? { status: 500, body: {} } : api(...args));
  await expect(button(page, 'Try Again')).toBeVisible();
  failed = false;
  await button(page, 'Try Again').click();
  await expect(rows(page)).toHaveCount(13);
});

test('Use Services at any size › narrow to wide and back keeps selection and query', async ({ page }) => {
  await open(page, 'running');
  await page.setViewportSize({ width: 360, height: 420 });
  await search(page).fill('proxy');
  await page.getByTestId('service-nginx').click();
  await expect(page.getByTestId('state')).toContainText('Up 3 days');
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.getByTestId('service-nginx')).toBeVisible();
  await expect(page.getByTestId('state')).toContainText('Up 3 days');
  await page.setViewportSize({ width: 360, height: 420 });
  await button(page, 'Running').click();
  await expect(search(page)).toHaveValue('proxy');
});

test('Inspect services where changes aren’t allowed › missing capability defaults to read only', async ({ page }) => {
  await open(page, 'service', api => async (...args) => {
    const answer = await api(...args);
    if (answer.manager) delete answer.manager.changes;
    return answer;
  });
  await expect(page.getByTestId('state')).toContainText('Up 3 days');
  await expect(page.getByTestId('stop-service')).toHaveCount(0);
  await expect(page.getByTestId('description')).toHaveJSProperty('inert', true);
});

test('Inspect services where changes aren’t allowed › settings are inert and actions absent', async ({ page }) => {
  await open(page, 'readonly');
  for (const id of ['start-service','stop-service','restart-service','unregister-service']) {
    await expect(page.getByTestId(id)).toHaveCount(0);
  }
  for (const id of ['restart-policy','start-automatically','new-service']) {
    await expect(page.getByTestId(id)).toHaveJSProperty('disabled', true);
  }
  await expect(page.getByTestId('description')).toHaveJSProperty('inert', true);
});
