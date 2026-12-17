import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

const service = 'mail.example.test';
const account = 'studio.backup.notifications+production@accounts.example.test';

test('service and account together identify an item', async ({ page }) => {
  await openStory(page, 'molecules-credentiallist--two-accounts');
  const active = page.getByTestId('item-mail.example.test/alex@example.test');
  await expect(active).toHaveAttribute('aria-current', 'true');
  const second = page.getByTestId('item-' + service + '/' + account);
  await expect(second).not.toHaveAttribute('aria-current');
  await expect(second).toHaveAccessibleName(service + ', account ' + account);
  await expect(page.getByTestId('list').getByRole('button')).toHaveCount(2);
});

test('a compact item keeps the complete account available', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page, 'molecules-credentiallist--phone');
  await expect(page.getByTestId('list')).toHaveClass(/\binset\b/);
  const entry = page.getByTestId('item-' + service + '/' + account);
  await entry.focus();
  await expect(entry).toBeFocused();
  await expect(entry.getByTestId('identity-label').last()).toHaveAttribute('title', account);
  await expect(page.getByTestId('item-mail.example.test/alex@example.test')).not.toHaveAttribute('aria-current');
});

test('resizing a long identity restores the complete value without a resize loop', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page, 'atoms-identitylabel--long-account');
  const label = page.getByTestId('identity-label');
  await expect(label).toHaveText(/^studio.*….*test$/);
  await expect(label).toHaveAttribute('title', account);
  await page.setViewportSize({ width: 1000, height: 700 });
  await expect(label).toHaveText(account);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(label).toHaveText(/^studio.*….*test$/);
  expect(errors).toEqual([]);
});
