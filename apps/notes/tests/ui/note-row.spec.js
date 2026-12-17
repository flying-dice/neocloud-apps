import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a pinned result identifies the folder and delivers selection and menu actions', async ({ page }) => {
  await openStory(page, 'molecules-noterow--pinned');
  const row = page.getByTestId('notes-note-42');
  await expect(row).toHaveAccessibleName('Launch notes, 09:41, Confirm the release date, in Work, pinned');
  await expect(row.getByTestId('notes-time-42')).toHaveText('09:41');
  await expect(row).toHaveAttribute('aria-current', 'false');
  await row.click();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await row.click({ button: 'right' });
  await expect(page.getByTestId('note-menu-target')).toHaveText('42');
});

test('a folder row announces a single time without repeating its scope', async ({ page }) => {
  await openStory(page, 'molecules-noterow--single-folder');
  const row = page.getByTestId('notes-note-42');
  await expect(row).toHaveAccessibleName('Launch notes, Yesterday, Confirm the release date');
  await expect(row.getByTestId('notes-time-42')).toHaveCount(1);
});
