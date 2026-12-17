import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('one unreadable service leaves other units usable', async ({ page }) => {
  await openStory(page, 'molecules-servicereadings--partial');
  const active = page.getByTestId('row-archive.service');
  await expect(active).toHaveAttribute('aria-current', 'true');
  await expect(active.getByTestId('reading')).toContainText('Running · PID 721');
  await expect(active).toHaveAccessibleDescription(/Starts automatically/);
  const denied = page.getByTestId('row-index.service');
  await expect(denied.getByTestId('reading')).toContainText('Unknown · The manager refused this reading.');
  await denied.focus();
  await expect(denied).toBeFocused();
});

test('phone rows state their status in words', async ({ page }) => {
  await openStory(page, 'molecules-servicereadings--phone');
  const row = page.getByTestId('row-archive.service');
  await expect(row).toHaveAttribute('aria-current', 'false');
  await expect(row.locator('.sv-tile')).toHaveCount(0);
  await expect(row.getByTestId('service-state')).toContainText('Running');
  await expect(page.getByTestId('row-index.service').getByTestId('service-state')).toContainText('Unknown');
});
