import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('a scoped read-only list distinguishes the selected container', async ({ page }) => {
  await openStory(page, 'molecules-containerrows--read-only');
  const rows = page.getByTestId('container-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAttribute('aria-current', 'true');
  await expect(rows.first()).toHaveAccessibleName(/shop-api-1.*shop-api:2.3.*Running/);
  await expect(page.getByTestId('row-switch')).toHaveCount(0);
  await rows.last().focus();
  await expect(rows.last()).toBeFocused();
});

test('phone state pills remain descriptive without selection', async ({ page }) => {
  await openStory(page, 'molecules-containerrows--phone');
  const rows = page.getByTestId('container-row');
  await expect(rows.first()).toHaveAttribute('aria-current', 'false');
  await expect(rows.first().getByTestId('container-state')).toContainText('Running');
  await expect(rows.last().getByTestId('container-state')).toContainText('Stopped');
});
