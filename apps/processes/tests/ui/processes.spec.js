import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('scoped readings label cumulative ticks and resident memory', async ({ page }) => {
  await openStory(page, 'molecules-processreadings--scoped');
  const row = page.getByTestId('process-row').first();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(row).toHaveAccessibleName('archive, PID 81 · UID 501, 292 CPU ticks, 4 MB memory, Managed');
  await expect(row.getByTestId('process-cpu')).toHaveText('292');
  await expect(row.getByTestId('process-tile')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('process-memory').last()).toHaveText('0 B');
});

test('a replacement at the same PID does not inherit selection', async ({ page }) => {
  await openStory(page, 'molecules-processreadings--reused-pid');
  const row = page.getByTestId('process-row').first();
  await row.focus();
  await expect(row).toBeFocused();
  await expect(row).toHaveAttribute('data-process-id', 'boot1:81:22');
  await expect(row).toHaveAttribute('aria-current', 'false');
});
