import { expect, test } from '@playwright/test';
import { openScreen, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { withoutFrontMatter } from '../../src/model.ts';
import { skillsApi } from './fixtures.js';

async function open(page, id, device) {
  const screen = prototypeScreens(new URL('../../', import.meta.url), device).find(item => item.id === id);
  if (!screen?.spec) throw new Error(`Missing Skills screen ${id}`);
  const api = skillsApi(screen.web?.fixture);
  await openScreen(page, screen, { api });
  return api;
}

const search = page => page.getByRole('textbox', { name: 'Search' });
const editor = page => page.getByTestId('editor-text');
const button = (page, name) => page.getByRole('button', { name, exact: true });

test.describe('Browse skills', () => {
  test('refresh the list on reconnect', async ({ page }) => {
    const api = await open(page, 'list');
    await expect(page.getByTestId('skill-6')).toBeVisible();
    api('DELETE', 'skills/6');
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('skill-6')).toHaveCount(0);
    await expect(page.getByText('5 skills', { exact: true })).toBeVisible();
  });

  test('fit every row at 320 points in name order', async ({ page }) => {
    await open(page, 'list');
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(page.locator('nc-row[data-testid^="skill-"]')).toHaveCount(6);
    expect(await page.locator('nc-row[data-testid^="skill-"]').evaluateAll(rows =>
      rows.map(row => row.dataset.testid))).toEqual(['skill-1', 'skill-2', 'skill-3', 'skill-6', 'skill-4', 'skill-5']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test('Find a skill › clear a search within a tag', async ({ page }) => {
  await open(page, 'tag');
  await search(page).fill('DRAFT');
  await expect(page.getByTestId('skill-2')).toBeVisible();
  await expect(page.getByTestId('skill-1')).toHaveCount(0);
  await search(page).fill('');
  await expect(page.getByTestId('skill-1')).toBeVisible();
  await expect(page.getByTestId('skill-3')).toHaveCount(0);
});

test.describe('Add a skill or a file', () => {
  test('enforce name and description limits while typing', async ({ page }) => {
    await open(page, 'new-skill');
    const field = page.getByRole('textbox', { name: 'Name' });
    const add = page.getByTestId('form-done');
    for (const value of ['_bad', 'RELEASE-CHECK', 'a'.repeat(65)]) {
      await field.fill(value);
      await expect(add).toHaveAttribute('disabled');
    }
    await field.fill('a'.repeat(64));
    await expect(add).not.toHaveAttribute('disabled');
    const description = page.getByRole('textbox', { name: 'Description' });
    await description.fill('a'.repeat(1001));
    await expect(add).toHaveAttribute('disabled');
    await expect(page.getByText(/this has 1,001/)).toBeVisible();
    await description.fill('a'.repeat(1000));
    await expect(add).not.toHaveAttribute('disabled');
  });

  test('refuse reserved, duplicate and out-of-bounds paths', async ({ page }) => {
    await open(page, 'new-file');
    const field = page.getByRole('textbox', { name: 'Path' });
    const add = page.getByTestId('form-done');
    for (const value of ['SKILL.md', 'checks.md', '../escape', '/absolute', 'a'.repeat(501)]) {
      await field.fill(value);
      await expect(add).toHaveAttribute('disabled');
    }
    await field.fill('a'.repeat(500));
    await expect(add).not.toHaveAttribute('disabled');
  });
});

test('Rename a skill › persist the changed name', async ({ page }) => {
  const api = await open(page, 'rename-skill');
  const field = page.getByRole('textbox', { name: 'Name' });
  await expect(field).toHaveValue('release-check');
  await expect(page.getByTestId('form-done')).toHaveAttribute('disabled');
  await field.fill('publish');
  await page.getByTestId('form-done').click();
  await expect.poll(() => api('GET', 'skills/1').name).toBe('publish');
  await expect(page.getByTestId('form')).toHaveCount(0);
});

test('Keep or discard unsaved changes › Escape preserves the draft until confirmed', async ({ page }) => {
  await open(page, 'editor');
  const draft = '  Draft\nline two\n';
  await editor(page).fill(draft);
  await page.keyboard.press('Escape');
  await page.getByText('Keep Editing', { exact: true }).click();
  await expect(editor(page)).toHaveValue(draft);
});

test.describe('Recover from a failure', () => {
  test('retry the exact refused text', async ({ page }) => {
    const api = await open(page, 'save-error');
    const draft = await editor(page).inputValue();
    expect(draft).toContain('Check the release notes link last.');
    await page.getByText('OK', { exact: true }).click();
    await expect(editor(page)).toHaveValue(draft);
    await page.getByTestId('editor-save').click();
    await expect(editor(page)).toHaveCount(0);
    expect(api('GET', 'skills/1').files[0].text).toBe(draft);
  });

  test('a save cannot recreate a deleted skill', async ({ page }) => {
    const api = await open(page, 'editor');
    await editor(page).fill('Draft');
    api('DELETE', 'skills/1');
    await page.getByTestId('editor-save').click();
    await expect(page.getByText(/There is no such skill/)).toBeVisible();
    await expect(editor(page)).toHaveValue('Draft');
    expect(api('GET', 'skills').skills.map(skill => skill.name)).not.toContain('release-check');
  });

  test('enable save at the file limit and refuse longer or blank instructions', async ({ page }) => {
    await open(page, 'editor');
    const save = page.getByTestId('editor-save');
    await expect(save).toHaveAttribute('disabled');
    await editor(page).fill('  ');
    await expect(page.getByText('SKILL.md can’t be blank.')).toBeVisible();
    await expect(save).toHaveAttribute('disabled');
    await editor(page).fill('a'.repeat(200001));
    await expect(page.getByText(/Over 200,000/)).toBeVisible();
    await expect(save).toHaveAttribute('disabled');
    await editor(page).fill('a'.repeat(200000));
    await expect(save).not.toHaveAttribute('disabled');
  });
});

test('Edit a file › save only the open file and return to reading', async ({ page }) => {
  const api = await open(page, 'editor');
  const files = api('GET', 'skills/1').files;
  await editor(page).fill('# Draft\n\nReady');
  await expect(page.getByText('3 lines · 14 characters')).toBeVisible();
  await page.getByTestId('editor-save').click();
  await expect(page.getByText('Ready', { exact: true })).toBeVisible();
  expect(api('GET', 'skills/1').files).toEqual([{ ...files[0], text: '# Draft\n\nReady', revision: 2 }, ...files.slice(1)]);
});

test.describe('Edit a file › preview only what is behind the front matter', () => {
  for (const [style, name] of [['>', 'folded'], ['|', 'literal']]) {
    test(`with an indented --- in ${name} text`, async ({ page }) => {
      await open(page, 'editor');
      await editor(page).fill(`---\ndescription: ${style}\n  First\n  ---\n  Hidden\ntags: [release]\n--- \t\n\n# Shown\n`);
      await page.getByRole('tab', { name: 'Preview', exact: true }).click();
      await expect(page.getByTestId('editor').getByRole('heading', { name: 'Shown', exact: true })).toBeVisible();
      await expect(page.getByTestId('editor').locator('.markdown')).toHaveText('Shown');
    });
  }

  // A text field has no Windows line ends, so these go to the rule itself. scripts/neoc2.host.test.mjs compares it with the backend.
  test('with Windows line ends, at the end of the file, and without a closing line', () => {
    expect(withoutFrontMatter('---\r\ndescription: |\r\n  First\r\n  ---\r\n  last\r\n---\t \r\n\r\n# Shown\r\n')).toBe('# Shown\r\n');
    expect(withoutFrontMatter('---\ntags: [release]\n---')).toBe('');
    expect(withoutFrontMatter('---\r\ntags: [release]\r\n--- ')).toBe('');
    const open = '---\ntags: [release]\n  ---\n# Shown\n';
    expect(withoutFrontMatter(open)).toBe(open);
  });
});

test('Copy a file’s text › include all front matter without editing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
  });
  const api = await open(page, 'file');
  const before = api('GET', 'skills/1');
  await page.getByTestId('file-more').click();
  await page.getByText('Copy', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(before.files[0].text);
  expect(api('GET', 'skills/1')).toEqual(before);
});

test('Give a skill the whole window › restore the filtered list beside the same skill', async ({ page }) => {
  await open(page, 'list', 'iPad (7th generation)');
  await search(page).fill('evidence');
  await page.getByTestId('skill-1').click();
  await button(page, 'Full Screen').click();
  await expect(page.getByTestId('file-checks.md')).toBeVisible();
  await button(page, 'Exit Full Screen').click();
  await expect(search(page)).toHaveValue('evidence');
  await expect(page.getByTestId('file-checks.md')).toBeVisible();
});

test('Rename a file › keep its contents at the new path', async ({ page }) => {
  const api = await open(page, 'file-menu');
  const before = api('GET', 'skills/1').files[1];
  await page.getByText('Rename File', { exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Path' });
  await expect(field).toHaveValue('checks.md');
  await field.fill('rollout.md');
  await expect(page.getByTestId('form-done')).toHaveAttribute('disabled');
  await field.fill('docs/checks.md');
  await page.getByTestId('form-done').click();
  await expect.poll(() => api('GET', 'skills/1').files[1]).toEqual({ ...before, path: 'docs/checks.md', revision: before.revision + 1 });
  await expect(page.getByTestId('form')).toHaveCount(0);
});

test('Browse by tag › return to all skills when the last matching skill disappears', async ({ page }) => {
  const api = await open(page, 'tag');
  await expect(page.getByTestId('skill-2')).toBeVisible();
  await expect(page.getByTestId('skill-3')).toHaveCount(0);
  api('DELETE', 'skills/1');
  api('DELETE', 'skills/2');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('skill-3')).toBeVisible();
  await expect(page.getByTestId('skill-2')).toHaveCount(0);
});

test('Read a skill › protect the main file from removal and renaming', async ({ page }) => {
  await open(page, 'file');
  await page.getByTestId('file-more').click();
  await expect(page.getByText('Copy', { exact: true })).toBeVisible();
  await expect(page.getByText('Delete File', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Rename File', { exact: true })).toHaveCount(0);
});

test('Recover from a failure › keep a local draft when the stored file changes', async ({ page }) => {
  const api = await open(page, 'editor');
  await editor(page).fill('My draft');
  api('PATCH', 'skills/1/files/101', { text: 'Other window', revision: 1 });
  await page.getByTestId('editor-save').click();
  await expect(page.getByText(/This file changed elsewhere/)).toBeVisible();
  await expect(editor(page)).toHaveValue('My draft');
  expect(api('GET', 'skills/1').files[0].text).toBe('Other window');
});

test('Keep or discard unsaved changes › discard returns to the saved instructions', async ({ page }) => {
  const api = await open(page, 'discard');
  const saved = api('GET', 'skills/1').files[0].text;
  await page.getByText('Discard Changes', { exact: true }).click();
  await expect(editor(page)).toHaveCount(0);
  await page.getByTestId('edit').click();
  await expect(editor(page)).toHaveValue(saved);
});

test('Add a skill › clear the filter and send a multiline description intact', async ({ page }) => {
  const api = await open(page, 'search');
  await page.getByTestId('add-skill').click();
  const description = 'First line\ntags: [other]';
  await page.getByRole('textbox', { name: 'Name' }).fill('deploy');
  await page.getByRole('textbox', { name: 'Description' }).fill(description);
  await page.getByTestId('form-done').click();
  await expect(page.getByTestId('file-SKILL.md')).toBeVisible();
  expect(api('GET', 'skills/7').metadata.description).toBe(description);
  await button(page, 'All Skills').click();
  await expect(search(page)).toHaveValue('');
  await expect(page.getByTestId('skill-7')).toBeVisible();
});
