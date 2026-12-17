import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the inspector keeps the last identity visible after the process quits', async ({ page }) => {
  await openStory(page, 'organisms-processoverview--managed');
  await expect(page.getByTestId('process-header')).toContainText('PID 81 · UID 501');
  await expect(page.getByTestId('process-state')).toContainText('Running');
  await expect(page.getByTestId('terminate')).toBeEnabled();
  await openStory(page, 'organisms-processoverview--quit');
  await expect(page.getByTestId('process-state')).toContainText('Has quit');
  await expect(page.getByTestId('process-name')).toHaveText('archive');
  await expect(page.getByTestId('terminate')).toBeDisabled();
});

test('both unavailable actions explain the restriction, including a failed refresh', async ({ page }) => {
  for (const story of ['unmanaged', 'refresh-failed']) {
    await openStory(page, 'organisms-processoverview--' + story);
    const reason = page.getByTestId('ending-reason');
    await expect(reason).toBeVisible();
    for (const id of ['terminate', 'force-terminate']) {
      await expect(page.getByTestId(id)).toBeDisabled();
      await expect(page.getByTestId(id)).toHaveAccessibleDescription(await reason.innerText());
    }
  }
  await expect(page.getByRole('status')).toContainText('Provider unavailable.');
});
