import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('read-only hosting separates enabled state from actual publication', async ({ page }) => {
  await openStory(page, 'molecules-publishedsites--hosted');
  const rows = page.getByTestId('open-site');
  await expect(rows.first()).toHaveAttribute('aria-current', 'true');
  await expect(rows.first()).toHaveAccessibleName(/Handbook.*127\.0\.0\.1:8081/);
  await expect(rows.last()).toHaveAccessibleDescription('Site is On');
  await expect(rows.last()).toContainText('Not served yet');
  await expect(page.getByTestId('site-switch-10')).toHaveCount(0);
  await expect(rows.last().getByTestId('site-tile')).toHaveAttribute('data-tone', 'tint');
});

test('stale phone results retain the names without promising a live address', async ({ page }) => {
  await openStory(page, 'molecules-publishedsites--stale');
  const row = page.getByTestId('open-site').first();
  await row.focus();
  await expect(row).toBeFocused();
  await expect(row).toHaveAttribute('aria-current', 'false');
  await expect(row).toHaveAccessibleName(/Handbook.*Last known status/);
  await expect(row).not.toContainText('127.0.0.1');
});
