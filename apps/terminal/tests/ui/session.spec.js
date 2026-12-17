import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('recovery depends on whether a session ever started', async ({ page }) => {
  await openStory(page, 'organisms-sessioncontrols--starting');
  await expect(page.getByRole('status')).toHaveText('Starting the shell…');
  await expect(page.getByRole('button')).toHaveCount(0);
  for (const [state, action] of [['failed', 'Try Again'], ['ended', 'New Session']]) {
    await openStory(page, 'organisms-sessioncontrols--' + state);
    await expect(page.getByRole('button')).toHaveCount(1);
    await expect(page.getByRole('button')).toHaveAccessibleName(action);
    await expect(page.getByTestId('terminal-keys')).toBeHidden();
  }
});

test('a temporary interruption keeps touch input and explains what happens next', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, 'organisms-sessioncontrols--away');
  await expect(page.getByTestId('terminal-message')).toContainText('when the connection is back');
  await expect(page.getByTestId('terminal-keys')).toBeVisible();
  await openStory(page, 'organisms-sessioncontrols--running');
  await expect(page.getByTestId('terminal-status')).toBeHidden();
  await expect(page.getByTestId('terminal-keys')).toBeVisible();
});
