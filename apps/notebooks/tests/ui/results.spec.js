import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('only the split view highlights the adjacent note without changing row order', async ({ page }) => {
  const rows = page.getByTestId('note-row');
  await openStory(page, 'organisms-notebookresults--split-view');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('Launch plan');
  await expect(rows.last()).toHaveAttribute('aria-current', 'true');
  await openStory(page, 'organisms-notebookresults--phone');
  await expect(rows.last()).toHaveAttribute('aria-current', 'false');
  await expect(rows.last()).toContainText('Yesterday');
});

test('a search names its notebook and only load failure offers an action', async ({ page }) => {
  const empty = page.getByTestId('empty-state');
  for (const [id, heading, text] of [
    ['new-notebook', 'No Notes', 'A note is Markdown.'],
    ['no-bookmarks', 'No Notes Here', 'Bookmark a note'],
    ['no-matches', 'Nothing Found', 'No note in “Work” has “design”'],
  ]) {
    await openStory(page, 'organisms-notebookresults--' + id);
    await expect(empty.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(empty).toContainText(text);
    await expect(empty.getByRole('button')).toHaveCount(0);
  }
  await openStory(page, 'organisms-notebookresults--load-failed');
  await expect(page.getByTestId('retry-notebook')).toHaveAttribute('data-action', 'reload');
  await expect(page.getByTestId('retry-notebook')).toHaveAccessibleName('Try Again');
});
