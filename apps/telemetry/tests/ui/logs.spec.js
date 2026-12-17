import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('selection distinguishes matching record IDs from different writers', async ({ page }) => {
  await openStory(page, 'molecules-logrecords--multiple-writers');
  const rows = page.getByTestId('log-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).not.toHaveAttribute('aria-current');
  await expect(rows.last()).toHaveAttribute('data-writer', 'pages');
  await expect(rows.last()).toHaveAttribute('aria-current', 'true');
  await expect(rows.last()).toHaveAccessibleName('Site unavailable');
  await expect(rows.last()).toHaveAccessibleDescription(/Warn · pages.*23:59:59.000/);
  await expect(rows.first().getByTestId('log-timestamp')).toHaveAttribute('datetime', '2026-01-01T00:00:00.125Z');
});

test('the inspector expands the UTC clock across a date boundary', async ({ page }) => {
  await openStory(page, 'atoms-logtimestamp--expanded');
  await expect(page.getByTestId('log-timestamp')).toHaveText('2026-01-01 00:00:00.125 UTC');
});
