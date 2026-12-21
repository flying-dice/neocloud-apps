import { test, expect } from '@playwright/test';
import { FIRST_NOTE_ID, FIRST_NOTEBOOK_ID } from './fixtures.js';
import { openNotebooks } from './setup.js';

const notes = api => api.snapshot().notes;
const getNote = (api, id = 1) => notes(api).find(note => note.id === id);
const markdown = page => page.getByLabel('Markdown', { exact: true });
const title = page => page.getByLabel('Title', { exact: true });
const refused = { status: 500, body: { error: 'VOS didn’t answer.' } };

test.describe('Browse notes', () => {
  test('refresh an open note when another writer saves', async ({ page }) => {
    const api = await openNotebooks(page, 'note');
    await expect(page.getByText('This week', { exact: true })).toBeVisible();
    api('PATCH', 'notes/1', { body: 'Outside revision', revision: 1 });
    await expect(page.getByTestId('note').getByText('Outside revision', { exact: true })).toBeVisible({ timeout: 6000 });
  });
});

test.describe('Write a note', () => {
  test('autosave without leaving the editor', async ({ page }) => {
    const api = await openNotebooks(page, 'new');
    await markdown(page).fill('A first draft');
    await expect.poll(() => getNote(api, FIRST_NOTE_ID).body).toBe('A first draft');
    await expect(page.getByRole('status')).toHaveText('Saved');
  });

  test('warn near the limit and save only the corrected text', async ({ page }) => {
    const api = await openNotebooks(page, 'new');
    const field = markdown(page);
    const status = page.getByRole('status');
    const valid = 'a'.repeat(190000);
    await field.fill(valid);
    await expect(status).toContainText('190,000 of 200,000');
    await expect(status).toHaveText('Saved · 190,000 of 200,000 characters');
    expect(getNote(api, FIRST_NOTE_ID).body === valid).toBe(true);
    await field.fill('b'.repeat(200001));
    await expect(status).toContainText('Not Saved');
    // Not Saved appears only once the debounced save has finished checking the limit.
    expect(getNote(api, FIRST_NOTE_ID).body === valid).toBe(true);
    await field.fill('c'.repeat(200000));
    await expect.poll(() => getNote(api, FIRST_NOTE_ID).body.length).toBe(200000);
    await expect(status).toHaveText('Saved · 200,000 of 200,000 characters');
  });
});

test.describe('Read a note', () => {
  test('keep raw HTML and code literal while opening web links outside the app', async ({ page }) => {
    await openNotebooks(page, 'new');
    await markdown(page).fill('<b>plain</b> `[[Pricing]]` [Docs](https://example.org)\n\n```\n- [ ] Literal\n```');
    await page.getByTestId('done').click();
    await expect(page.getByTestId('note').getByText('<b>plain</b>', { exact: false })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Docs' })).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('link', { name: 'Pricing' })).toHaveCount(0);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  });
});

test.describe('Links and backlinks', () => {
  test('follow an existing link and return through its backlink', async ({ page }) => {
    await openNotebooks(page, 'note');
    await page.getByRole('link', { name: 'Pricing' }).click();
    await expect(page.locator('h1')).toHaveText('Pricing');
    await page.getByRole('button', { name: /^Launch plan,/ }).click();
    await expect(page.locator('h1')).toHaveText('Launch plan');
  });

  test('make the missing target and list its source', async ({ page }) => {
    const api = await openNotebooks(page, 'note');
    await page.getByRole('link', { name: 'Support playbook' }).click();
    await expect(markdown(page)).toHaveValue('');
    expect(getNote(api, FIRST_NOTE_ID).title).toBe('Support playbook');
    await page.getByTestId('done').click();
    await expect(page.getByRole('button', { name: /^Launch plan,/ })).toBeVisible();
  });
});

test.describe('Find and go to notes', () => {
  test('search outside bookmarks and restore the filter on clearing', async ({ page }) => {
    await openNotebooks(page, 'bookmarked');
    const search = page.getByRole('textbox', { name: 'Search' });
    await search.fill('THREE columns');
    await expect(page.getByTestId('note-2')).toBeVisible();
    await search.fill('%_[');
    await expect(page.getByText('No Results for “%_[”')).toBeVisible();
    await search.fill('');
    await expect(page.getByTestId('note-3')).toBeVisible();
    await expect(page.getByTestId('note-2')).toHaveCount(0);
  });

  test('open the best fuzzy match from the keyboard', async ({ page }) => {
    await openNotebooks(page, 'list');
    await page.keyboard.press('Meta+o');
    const field = page.getByRole('textbox', { name: 'Find or make a note' });
    await field.fill('prcng');
    await field.press('Enter');
    await expect(page.locator('h1')).toHaveText('Pricing');
  });
});

test('Today opens the same dated note twice', async ({ page }) => {
  const api = await openNotebooks(page, 'today');
  const dated = getNote(api, FIRST_NOTE_ID);
  expect(dated.title).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await markdown(page).fill('Morning log');
  await page.getByTestId('done').click();
  await expect.poll(() => getNote(api, FIRST_NOTE_ID).body).toBe('Morning log');
  await page.getByRole('button', { name: 'All Notes' }).click();
  await page.getByTestId('list-more').click();
  await page.getByText('Today’s Note').click();
  await expect(page.locator('h1')).toHaveText(dated.title);
  await expect(page.getByText('Morning log', { exact: true }).last()).toBeVisible();
  expect(notes(api)).toHaveLength(11);
});

test.describe('Rename a note', () => {
  test('reject reserved characters and overlong titles', async ({ page }) => {
    const api = await openNotebooks(page, 'write');
    for (const symbol of '[]|#^') {
      await title(page).fill('Draft' + symbol);
      await expect(page.getByText('A title can’t contain [ ] | # or ^.')).toBeVisible();
    }
    await title(page).fill('x'.repeat(121));
    await expect(page.getByText('A title can be at most 120 characters.')).toBeVisible();
    await markdown(page).focus();
    expect(getNote(api).title).toBe('Launch plan');
  });

  test('keep one heading and update incoming links', async ({ page }) => {
    const api = await openNotebooks(page, 'renamed');
    await expect(page.getByRole('heading', { name: 'Beta launch plan', exact: true })).toHaveCount(1);
    expect(getNote(api).body).toMatch(/^# Beta launch plan\n/);
    expect(getNote(api, 2).body).toContain('[[Beta launch plan]]');
  });
});

test('Remove a bookmark in the workspace', async ({ page }) => {
  const api = await openNotebooks(page, 'note-menu');
  await page.getByText('Remove Bookmark').click();
  await expect.poll(() => getNote(api).bookmarked).toBe(false);
});

test('Delete a note without erasing incoming links', async ({ page }) => {
  const api = await openNotebooks(page, 'delete');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect.poll(() => getNote(api)).toBeUndefined();
  expect(getNote(api, 2).body).toContain('[[Launch plan]]');
});

test('Open a new notebook only with a valid name', async ({ page }) => {
  const api = await openNotebooks(page, 'new-notebook');
  const field = page.getByRole('textbox', { name: 'Name' });
  await field.fill('x'.repeat(61));
  await expect(page.getByTestId('new-notebook-done')).toHaveAttribute('disabled', '');
  await field.fill('x'.repeat(60));
  await page.getByTestId('new-notebook-done').click();
  await expect.poll(() => api.snapshot(FIRST_NOTEBOOK_ID).notebook).toBe(FIRST_NOTEBOOK_ID);
  await page.getByTestId('place-all').click();
  await expect(page.getByText('No Notes', { exact: true })).toBeVisible();
});

test.describe('Tick tasks', () => {
  const task = page => page.getByRole('checkbox', { name: 'Agree the Pricing tiers' });

  test('save both states and expose them to assistive technology', async ({ page }) => {
    const api = await openNotebooks(page, 'note');
    for (const checked of [true, false]) {
      await task(page).click();
      await expect(task(page)).toBeChecked({ checked });
      await expect.poll(() => getNote(api).body).toContain(checked ? '[x] Agree' : '[ ] Agree');
    }
  });

  test('roll back a refused tick', async ({ page }) => {
    let attempts = 0;
    await openNotebooks(page, 'note', api => (method, path, body) => {
      if (method !== 'PATCH') return api(method, path, body);
      attempts++;
      return refused;
    });
    await task(page).click();
    await expect.poll(() => attempts).toBe(1);
    await expect(task(page)).not.toBeChecked();
  });
});

test.describe('Recover from a failure or an outside change', () => {
  test('keep mine replaces the outside revision', async ({ page }) => {
    const api = await openNotebooks(page, 'conflict');
    await page.getByText('Keep Mine', { exact: true }).click();
    await expect.poll(() => getNote(api).body).toContain('My unsaved line.');
    expect(getNote(api).revision).toBe(3);
  });

  test('use theirs replaces my unsaved text', async ({ page }) => {
    await openNotebooks(page, 'conflict');
    await page.getByText('Use Theirs', { exact: true }).click();
    await expect(markdown(page)).toHaveValue(/An agent’s line/);
    await expect(markdown(page)).not.toHaveValue(/My unsaved line/);
  });

  test('rescue deleted text under a new id', async ({ page }) => {
    const api = await openNotebooks(page, 'deleted');
    await page.getByText('Save as New Note', { exact: true }).click();
    await expect.poll(() => getNote(api, FIRST_NOTE_ID)?.body).toContain('Two tiers');
    expect(getNote(api, 3)).toBeUndefined();
  });

  test('keep the draft on failure and retry when typing resumes', async ({ page }) => {
    let offline = true;
    const api = await openNotebooks(page, 'new', api => (method, path, body) =>
      offline && method === 'PATCH' ? refused : api(method, path, body));
    await markdown(page).fill('Offline');
    await expect(page.getByRole('status')).toContainText('VOS didn’t answer');
    await expect(markdown(page)).toHaveValue('Offline');
    await expect(page.getByTestId('note-compose')).toHaveAttribute('disabled', '');
    offline = false;
    await markdown(page).fill('Online again');
    await expect.poll(() => getNote(api, FIRST_NOTE_ID).body).toBe('Online again');
    await expect(page.getByRole('status')).toHaveText('Saved');
  });
});

test('Delete a notebook and its notes only after confirmation', async ({ page }) => {
  const api = await openNotebooks(page, 'places');
  const row = page.getByTestId('notebook-2');
  for (const action of ['Cancel', 'Delete']) {
    const box = await row.boundingBox();
    const y = box.y + box.height / 2;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 100, y, { steps: 10 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    const alert = page.getByRole('alertdialog', { name: 'Delete “Research”?' });
    await expect(alert).toContainText('Its notes are deleted with it.');
    expect(api.snapshot(2).notes).toHaveLength(3);
    await alert.getByRole('button', { name: action }).click();
    await expect(alert).toHaveCount(0);
  }
  await expect(row).toHaveCount(0);
  expect(api.snapshot(2).notebook).toBe(1);
  expect(api('PATCH', 'notes/11', { revision: 1, body: 'Gone' }).status).toBe(404);
});

test('Tag a note without collecting code, headings, links or numbers', async ({ page }) => {
  await openNotebooks(page, 'new');
  await markdown(page).fill('# Heading\n#Design/Tool_2-x #1 `#code` [[Pricing#Tiers]] https://example.org/#fragment');
  await page.getByTestId('done').click();
  const tags = page.getByRole('button', { name: /^Tag / });
  await expect(tags).toHaveCount(1);
  await expect(tags).toHaveAccessibleName('Tag design/tool_2-x');
  await tags.click();
  await page.getByRole('button', { name: 'All Notes' }).click();
  await expect(page.getByTestId(`note-${FIRST_NOTE_ID}`)).toBeVisible();
  await expect(page.getByTestId('note-1')).toHaveCount(0);
});

test('Graph counts distinct linked pairs and fits a narrow phone', async ({ page }) => {
  await openNotebooks(page, 'graph');
  await page.setViewportSize({ width: 320, height: 640 });
  const graph = page.getByTestId('graph');
  const points = graph.locator('button[data-testid^="graph-"]');
  await expect(points).toHaveCount(10);
  await expect(graph.locator('line')).toHaveCount(8);
  await expect.poll(() => points.evaluateAll(nodes => nodes.every(node => {
    const rect = node.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
  }))).toBe(true);
});

test('Retry loading the notebook after an outage', async ({ page }) => {
  let offline = true;
  await openNotebooks(page, 'list', api => (...args) => offline ? refused : api(...args));
  await expect(page.getByText('Notes Didn’t Load')).toBeVisible();
  offline = false;
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByTestId('note-1')).toBeVisible();
});

test('Cap search results at fifty and prefer title matches', async ({ page }) => {
  await openNotebooks(page, 'list', api => {
    for (let i = 0; i < 55; i++) {
      const { body } = api('POST', 'notes', { notebook_id: 1, title: 'Sample ' + i });
      api('PATCH', 'notes/' + body.id, { revision: 1, body: 'Extra needle' });
    }
    api('POST', 'notes', { notebook_id: 1, title: 'Needle' });
    return api;
  });
  await page.getByRole('textbox', { name: 'Search' }).fill('needle');
  const hits = page.getByTestId('notes').locator('[data-testid^="note-"]');
  await expect(hits).toHaveCount(50);
  await expect(hits.first()).toContainText('Needle');
});

test('Keep one notebook when the others are gone', async ({ page }) => {
  await openNotebooks(page, 'places', api => {
    for (const id of [2, 3, 4]) api('DELETE', 'notebooks/' + id);
    return api;
  });
  await expect(page.getByTestId('notebook-1')).toBeVisible();
  await expect(page.getByTestId('notebook-1').locator('nc-action[swipe]')).toHaveCount(0);
});

test('Refuse an overlong link without creating a note', async ({ page }) => {
  const api = await openNotebooks(page, 'new');
  await markdown(page).fill('Open [[' + 'x'.repeat(121) + '|Too long]] here.');
  await page.getByTestId('done').click();
  const link = page.getByRole('link', { name: 'Too long' });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator('h1')).toHaveText('Untitled');
  expect(notes(api)).toHaveLength(11);
  test.fail(true, '#28 · 004: following an overlong link is refused silently. The reader needs an explanation.');
  await expect(page.getByText('A title can be at most 120 characters.')).toBeVisible();
});

test('Explain why a rename was refused without changing the title', async ({ page }) => {
  let attempted;
  const api = await openNotebooks(page, 'write', api => (method, path, body) => {
    if (path !== 'notes/1/title') return api(method, path, body);
    attempted = body.title;
    return refused;
  });
  await title(page).fill('Revised plan');
  await markdown(page).focus();
  await expect.poll(() => attempted).toBe('Revised plan');
  expect(getNote(api).title).toBe('Launch plan');
  test.fail(true, '#28 · 016: a refused rename leaves the title unchanged but the editor gives no explanation.');
  await expect(page.getByTestId('note')).toContainText('VOS didn’t answer');
});
