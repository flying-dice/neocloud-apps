import { expect, test } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { processesApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));
async function open(page, id = 'list', intercept) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error('Unknown Processes screen ' + id);
  const api = processesApi(screen.web?.query);
  await openScreen(page, screen, { api: intercept ? intercept(api) : api });
  return api.state;
}
const rows = page => page.locator('[data-testid^="process-"]');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const search = page => page.getByRole('textbox', { name: 'Search' });
const readAgain = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
async function choose(page, menu, name) {
  await page.getByTestId('more').click();
  await page.getByText(menu, { exact: true }).click();
  await page.getByRole('menuitemradio', { name, exact: true }).click();
}
async function blocked(page) {
  for (const kind of ['terminate', 'force-terminate']) {
    const row = page.getByTestId('ending-' + kind);
    await expect(row).toBeVisible();
    await expect(row).toHaveJSProperty('disabled', true);
  }
}

test('See what is running › unmeasured CPU follows idle processes', async ({ page }) => {
  await open(page);
  await expect(rows(page).first()).toContainText('119%');
  await expect(rows(page).last()).toContainText('No CPU yet');
  await expect(rows(page)).toHaveCount(22);
});

test('Find a process › name fragments ignore case and PID matches only prefixes', async ({ page }) => {
  await open(page);
  await search(page).fill('DeXe');
  await expect(rows(page)).toHaveText([/indexer/]);
  await search(page).fill('18');
  await expect(rows(page)).toHaveText([/18442/, /1801/, /1802/, /1803/]);
  await search(page).fill('');
  await expect(rows(page)).toHaveCount(22);
});

test.describe('Sort the programs', () => {
  for (const [order, first] of [['PID', 'systemd'], ['Name', 'bash'], ['Memory', 'indexer']]) {
    test(order + ' puts ' + first + ' first', async ({ page }) => {
      await open(page);
      await choose(page, 'Sort By', order);
      await expect(rows(page).first().locator('.name')).toHaveText(first);
    });
  }

  test('ties keep lower PIDs first after filtering', async ({ page }) => {
    await open(page, 'list', api => {
      api.state.list.reverse();
      for (const row of api.state.list) row.cpu_percent = 10;
      return api;
    });
    await search(page).fill('nginx');
    await expect(rows(page)).toHaveText([/918/, /919/, /920/]);
  });
});

test.describe('Choose how often to refresh', () => {
  for (const interval of ['Every Second', 'Every 5 Seconds']) {
    test(interval + ' updates the active selection', async ({ page }) => {
      await open(page);
      await choose(page, 'Refresh', interval);
      await expect(page.getByText('Updates ' + interval.toLowerCase())).toBeVisible();
      await page.getByTestId('more').click();
      await page.getByText('Refresh', { exact: true }).click();
      await expect(page.getByRole('menuitemradio', { name: interval })).toHaveAttribute('aria-checked', 'true');
    });
  }

  test('Never still refreshes on reconnect', async ({ page }) => {
    const state = await open(page);
    await choose(page, 'Refresh', 'Never');
    state.list[0].name = 'reconnected';
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('process-1')).toContainText('reconnected');
  });

  test('Never pauses the timer but allows manual refresh', async ({ page }) => {
    const state = await open(page);
    await choose(page, 'Refresh', 'Never');
    const before = state.reads;
    await page.waitForTimeout(2300);
    expect(state.reads).toBe(before);
    await page.getByTestId('more').click();
    await page.getByText('Refresh Now').click();
    await expect.poll(() => state.reads).toBe(before + 1);
  });

  test('a hidden window waits until it returns to read again', async ({ page }) => {
    const state = await open(page);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('online'));
    });
    const before = state.reads;
    await page.waitForTimeout(2300);
    expect(state.reads).toBe(before);
    await page.evaluate(() => { delete document.hidden; });
    await readAgain(page);
    await expect.poll(() => state.reads).toBe(before + 1);
  });

  test('queue a refresh while a slow reading finishes', async ({ page }) => {
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const state = await open(page, 'list', api => async (method, path) => {
      const result = await api(method, path);
      if (path === 'machine') await pending;
      return result;
    });
    await readAgain(page);
    await readAgain(page);
    await page.waitForTimeout(300);
    expect(state.reads).toBe(1);
    release();
    await expect.poll(() => state.reads).toBe(2);
    await expect(rows(page)).toHaveCount(22);
  });
});

test('Inspect a process › both paths remain selectable and details update in place', async ({ page }) => {
  const state = await open(page, 'process');
  const postgres = state.list.find(row => row.pid === 1748);
  const paths = page.getByTestId('process').locator('.path');
  await expect(paths).toHaveText([postgres.cmdline, postgres.exe]);
  for (const path of await paths.all()) await expect(path).toHaveCSS('user-select', 'text');
  postgres.threads = 87;
  await expect(page.locator('[aria-label="Threads, 87"]')).toBeVisible();
});

test.describe('Follow a program’s parent and children', () => {
  test('siblings follow PID order and navigation replaces the detail', async ({ page }) => {
    await open(page, 'process', api => {
      api.state.list.reverse();
      return api;
    });
    await expect(page.locator('[data-testid^="follow-"]')).toHaveText([/systemdPID 1/, /1801/, /1802/, /1803/]);
    await page.getByTestId('follow-1802').click();
    await expect(page.locator('.path').first()).toHaveText('postgres: 16/main: walwriter');
    await page.getByTestId('follow-1748').click();
    await page.getByTestId('follow-1').click();
    await expect(page.locator('.path').first()).toHaveText('/sbin/init splash');
    await expect(page.getByText('None', { exact: true })).toBeVisible();
    await button(page, 'All Processes').click();
    await expect(page.getByTestId('process-1748')).toBeVisible();
  });

  test('a missing parent cannot be followed', async ({ page }) => {
    await open(page, 'process', api => {
      api.state.list.shift();
      return api;
    });
    await expect(page.getByText('Not running')).toBeVisible();
    await expect(page.getByTestId('follow-1')).toHaveCount(0);
  });
});

for (const [screen, title, action] of [
  ['confirm-terminate', 'Terminate', 'terminate'],
  ['confirm-force', 'Force Terminate', 'force-terminate'],
]) {
  test.describe(action === 'terminate' ? 'Ask a program to quit' : 'Force a program to stop', () => {
    for (const cancel of ['Escape', 'Cancel']) {
      test(cancel + ' sends nothing', async ({ page }) => {
        const state = await open(page, screen);
        await expect(button(page, 'Cancel')).toBeVisible();
        if (cancel === 'Escape') await page.keyboard.press(cancel);
        else await button(page, cancel).click();
        await expect(button(page, 'Cancel')).toBeHidden();
        expect(state.posts).toEqual([]);
      });
    }

    test('one confirmed request followed by a fresh list', async ({ page }) => {
      const state = await open(page, screen);
      const proc = state.list.find(row => row.pid === 18442);
      expect(state.posts).toEqual([]);
      const before = state.reads;
      await button(page, title).click();
      await expect.poll(() => state.reads).toBeGreaterThan(before);
      await button(page, 'All Processes').click();
      await expect(page.getByTestId('process-18442')).toHaveCount(action === 'terminate' ? 1 : 0);
      expect(state.posts).toEqual([{ path: 'processes/' + proc.id + '/' + action, body: { confirm: true } }]);
    });
  });
}

test('Ask a program to quit › refusal never escalates', async ({ page }) => {
  const state = await open(page, 'confirm-terminate');
  state.refusal = 'permission_denied';
  await button(page, 'Terminate').click();
  await expect(page.getByText(/Ask an administrator/)).toBeVisible();
  expect(state.posts.map(post => post.path.split('/').pop())).toEqual(['terminate']);
});

test('Force a program to stop › the node can offer force alone', async ({ page }) => {
  await open(page, 'force-only');
  await expect(page.getByTestId('ending-terminate')).toHaveCount(0);
  await expect(page.getByTestId('ending-force-terminate')).toBeVisible();
});

test.describe('End only the program I chose', () => {
  test('a released selection loses both endings on the next reading', async ({ page }) => {
    const state = await open(page, 'process');
    await expect(page.getByTestId('ending-terminate')).not.toHaveAttribute('disabled');
    state.list.find(row => row.pid === 1748).refusal = 'released';
    await blocked(page);
    await expect(page.getByText(/Processes let go/)).toBeVisible();
    expect(state.posts).toEqual([]);
  });

  test('a replacement cannot inherit the open confirmation', async ({ page }) => {
    const state = await open(page, 'confirm-force');
    Object.assign(state.list.find(row => row.pid === 18442), { id: 'replacement', name: 'replacement' });
    await expect(page.getByText('PID 18442 · Has Quit')).toBeVisible();
    await button(page, 'Force Terminate').click();
    await expect(button(page, 'Cancel')).toBeHidden();
    await blocked(page);
    expect(state.posts).toEqual([]);
  });

  for (const [code, message] of [['pid_reused', /Nothing was stopped/], ['process_gone', /That program has quit/]]) {
    test('node reports ' + code + ' after confirmation', async ({ page }) => {
      const state = await open(page, 'confirm-force');
      state.refusal = code;
      await button(page, 'Force Terminate').click();
      await expect(page.getByText(message).first()).toBeVisible();
      expect(state.posts).toHaveLength(1);
    });
  }
});

test.describe('Understand why a program cannot be ended', () => {
  for (const screen of ['released', 'system', 'too-soon', 'zombie', 'own', 'stopped']) {
    test(screen + ' disables both endings', async ({ page }) => {
      await open(page, screen);
      await blocked(page);
    });
  }
});

test('See how busy the machine is › summary follows the timer', async ({ page }) => {
  const state = await open(page, 'machine');
  state.machine.load = [7.45, 2, 1];
  await expect(page.getByText('7.45')).toBeVisible();
});

test.describe('See each part of the machine', () => {
  test('missing load is explained', async ({ page }) => {
    await open(page, 'machine', api => {
      api.state.machine.load = null;
      return api;
    });
    await page.getByTestId('part-load').click();
    await expect(page.getByText('This machine didn’t report any.')).toBeVisible();
  });

  for (const [part, values] of [
    ['load', ['2.41', '1.87', '1.52']], ['swap', ['312 MB', '2 GB']], ['disks', ['214 GB', '512 GB']],
    ['network', ['1.2 MB/s', '340 KB/s']], ['about', ['node-01', 'Ubuntu 24.04.1 LTS', '6.12.9', 'x86_64', '22']],
  ]) {
    test(part + ' shows the reported values', async ({ page }) => {
      await open(page, 'machine');
      await page.getByTestId('part-' + part).click();
      const detail = page.getByTestId('part-screen-' + part);
      for (const value of values) await expect(detail.getByText(value, { exact: true })).toBeVisible();
    });
  }
});

test('Keep working when a reading fails › retry restores the first reading', async ({ page }) => {
  const state = await open(page, 'list', api => {
    api.state.unavailable = true;
    return api;
  });
  await expect(page.getByText('Readings Unavailable')).toBeVisible();
  state.unavailable = false;
  await button(page, 'Try Again').click();
  await expect(rows(page)).toHaveCount(22);
  await expect(page.getByText('Readings Unavailable')).toBeHidden();
});

test('Keep working when a reading fails › retain the selection until retry succeeds', async ({ page }) => {
  const state = await open(page, 'process');
  state.unavailable = true;
  await blocked(page);
  await expect(page.locator('[aria-label="Threads, 12"]')).toBeVisible();
  state.list.find(row => row.pid === 1748).threads = 37;
  state.unavailable = false;
  await readAgain(page);
  await expect(page.locator('[aria-label="Threads, 37"]')).toBeVisible();
  await expect(page.getByTestId('ending-terminate')).not.toHaveAttribute('disabled');
});

test.describe('Use any size of window', () => {
  test('keep a filtered selection while sorting and expanding on iPad', async ({ page }) => {
    await open(page);
    await page.setViewportSize({ width: 1080, height: 810 });
    await page.getByTestId('process-1748').click();
    await search(page).fill('nginx');
    await choose(page, 'Sort By', 'Name');
    await expect(page.getByTestId('process-1748')).toBeVisible();
    await page.getByTestId('expand').click();
    await expect(page.getByTestId('expand')).toHaveAttribute('aria-label', 'Exit Full Screen');
    await page.getByTestId('expand').click();
    await expect(page.getByTestId('process-1748')).toBeVisible();
    await expect(page.getByText(/PID 1748 · Sleeping/)).toBeVisible();
  });

  test('reach an ending in a small light window', async ({ page }) => {
    await open(page);
    await page.setViewportSize({ width: 360, height: 420 });
    await page.emulateMedia({ colorScheme: 'light' });
    await search(page).fill('1748');
    await page.getByTestId('process-1748').click();
    await page.getByTestId('ending-terminate').click();
    await expect(button(page, 'Cancel')).toBeInViewport();
  });
});

test('Work within what the node reports › absent measurements are not zero', async ({ page }) => {
  await open(page, 'process', api => {
    Object.assign(api.state.list.find(row => row.pid === 1748), { rss_kb: null, threads: null });
    return api;
  });
  for (const label of ['Memory', 'Threads']) await expect(page.locator('[aria-label="' + label + ', Not reported"]')).toBeVisible();
});
