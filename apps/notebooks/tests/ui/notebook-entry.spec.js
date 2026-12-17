import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a dated title preserves its tag tone while switching to a calendar', async ({ page }) => {
  const tile = page.getByTestId('note-tile-12');
  await openStory(page, 'atoms-notetile--labelled');
  await expect(tile).toBeVisible();
  const tone = await tile.getAttribute('data-tone');
  await expect(tile).not.toContainText('calendar');
  await openStory(page, 'atoms-notetile--daily');
  await expect(tile).toHaveAttribute('data-tone', tone);
  await expect(tile).toContainText('calendar');
});

test('opening a bookmarked entry selects its row and retains the context', async ({ page }) => {
  await openStory(page, 'molecules-notebookentry--bookmarked');
  const row = page.getByTestId('note-row');
  await expect(row).toHaveAccessibleName('Launch plan');
  await expect(row.getByRole('img', { name: 'Bookmarked' })).toBeVisible();
  await expect(row).toContainText('Review the final copy');
  await expect(row).toContainText('#launch · #writing');
  await expect(row).toHaveAttribute('aria-current', 'false');
  await row.click();
  await expect(row).toHaveAttribute('aria-current', 'true');
});
