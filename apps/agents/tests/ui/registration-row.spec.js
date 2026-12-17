import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('opening Info preserves the registration selection and returns focus to the sender', async ({ page }) => {
  await openStory(page, 'molecules-registrationrow--remote');
  const row = page.getByTestId('agents-row-11');
  const info = page.getByTestId('agents-info-11');
  await expect(row).toHaveAccessibleName('Build Bot, Remote, wss://build.example.test/acp');
  await expect(info).toHaveAccessibleName('Info for Build Bot');
  await info.press('Space');
  await expect(page.getByTestId('registration-info')).toContainText('/workspace');
  await expect(info).toHaveAttribute('aria-expanded', 'true');
  await expect(row).not.toHaveAttribute('aria-current', 'true');
  await page.getByTestId('close-info').click();
  await expect(info).toBeFocused();
  await row.click();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(info).toHaveAttribute('aria-expanded', 'false');
});

test('a shortened address retains both ends and the full accessible name', async ({ page }) => {
  await openStory(page, 'molecules-registrationrow--long-address');
  const address = page.getByTestId('agent-address-11');
  await expect(address).toHaveText(/^wss:.*….*acp$/);
  const full = await address.getAttribute('title');
  await expect(page.getByTestId('agents-row-11')).toHaveAccessibleName('Build Bot, Remote, ' + full);
});
