import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('the selected answer includes the full name and address', async ({ page }) => {
  await openStory(page, 'molecules-recordlist--dual-stack');
  const links = page.getByTestId('record-row');
  await expect(links).toHaveCount(2);
  await expect(links.first()).not.toHaveAttribute('aria-current');
  await expect(links.last()).toHaveAttribute('aria-current', 'true');
  await expect(links.last()).toHaveAccessibleName('nas.home');
  await expect(links.last()).toHaveAccessibleDescription(/2001:db8::10.*Also \*\.nas\.home/);
  await expect(links.last().getByTestId('record-tile')).toBeVisible();
});

test('phone links keep their identities without a selected tint', async ({ page }) => {
  await openStory(page, 'molecules-recordlist--phone');
  await expect(page.getByTestId('name-rows')).toHaveClass(/list-inset|\binset\b/);
  await expect(page.getByTestId('record-tile')).toHaveCount(0);
  const row = page.getByTestId('record-row').last();
  await row.focus();
  await expect(row).toBeFocused();
  await expect(row).toHaveAttribute('data-record', 'nas.home|2001:db8::10');
  await expect(row).not.toHaveAttribute('aria-current');
});
