import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('only the current account with permission can display the example value', async ({ page }) => {
  await openStory(page, 'organisms-credentialsummary--shown');
  await expect(page.getByTestId('password')).toHaveText('storybook sample text');
  await expect(page.getByTestId('password-toggle')).toHaveAccessibleName('Hide password');
  for (const id of ['account-changed', 'read-only']) {
    await openStory(page, 'organisms-credentialsummary--' + id);
    await expect(page.getByTestId('password-hidden')).toHaveAccessibleName('Password hidden');
    await expect(page.getByTestId('credential-summary')).not.toContainText('storybook sample text');
    await expect(page.getByTestId('password-toggle')).toHaveCount(id === 'read-only' ? 0 : 1);
  }
});

test('pending requests block repeated reveals and refusals allow retry', async ({ page }) => {
  await openStory(page, 'organisms-credentialsummary--asking');
  await expect(page.getByRole('status')).toContainText('Asking the keychain');
  await expect(page.getByTestId('password-toggle')).toHaveCount(0);
  await openStory(page, 'organisms-credentialsummary--refused');
  await expect(page.getByRole('alert')).toContainText('Unlock it');
  await expect(page.getByTestId('password-hidden')).toBeVisible();
  await expect(page.getByTestId('password-toggle')).toHaveAccessibleName('Show password');
});
