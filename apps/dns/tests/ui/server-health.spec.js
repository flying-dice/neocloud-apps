import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the switch announces the current port and remains locked during shutdown', async ({ page }) => {
  const status = page.getByTestId('server-status');
  const control = page.getByRole('switch', { name: 'DNS Server' });
  await openStory(page, 'organisms-serverhealth--answering');
  await expect(status).toHaveText('Answering on port 5353');
  await expect(control).toBeChecked();
  await expect(control).toBeEnabled();
  await openStory(page, 'organisms-serverhealth--turning-off');
  await expect(status).toHaveText('Turning off');
  await expect(control).toBeDisabled();
  await expect(page.getByTestId('server-warning')).toHaveCount(0);
});

test('the provider reason survives read-only mode without advertising recovery', async ({ page }) => {
  const warning = page.getByTestId('server-warning');
  await openStory(page, 'organisms-serverhealth--older-settings');
  await expect(warning).toContainText('Its container was made before the last change.');
  await expect(warning.getByRole('button', { name: 'Retry' })).toBeEnabled();
  await openStory(page, 'organisms-serverhealth--read-only');
  await expect(warning).toContainText('Port 53 is already in use.');
  await expect(page.getByTestId('server-switch')).toHaveCount(0);
  await expect(page.getByTestId('server-retry')).toHaveCount(0);
  await openStory(page, 'organisms-serverhealth--unavailable');
  await expect(page.getByTestId('service-status')).toContainText('can be edited');
  await expect(warning).toHaveCount(0);
});
