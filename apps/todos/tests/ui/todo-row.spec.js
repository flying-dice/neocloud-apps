import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('completion and detail actions stay independent', async ({ page }) => {
  await openStory(page, 'molecules-todorow--overdue');
  const check = page.getByTestId('todos-completion-17');
  const open = page.getByTestId('todos-open-17');
  await expect(open).toHaveAccessibleName('Call the dentist, Personal, Overdue, Yesterday, flagged');
  await expect(check).toHaveAccessibleName('Complete Call the dentist');
  const box = await check.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await check.click();
  await expect(check).toBeChecked();
  await expect(check).toHaveAccessibleName('Restore Call the dentist');
  await expect(open).toHaveAttribute('aria-current', 'false');
  await check.press('Space');
  await expect(check).not.toBeChecked();
  await open.click();
  await expect(open).toHaveAttribute('aria-current', 'true');
  await expect(check).not.toBeChecked();
});

test('a change in progress prevents an accidental second completion', async ({ page }) => {
  await openStory(page, 'atoms-completioncheck--saving');
  const check = page.getByTestId('todos-completion-17');
  await expect(check).toBeDisabled();
  await check.evaluate(button => button.click());
  await expect(check).not.toBeChecked();
});
