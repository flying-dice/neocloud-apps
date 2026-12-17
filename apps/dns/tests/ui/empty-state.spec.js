import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('empty collections leave creation to the toolbar, failed loads support retry', async ({ page }) => {
  const state = page.getByTestId('empty-state');
  await openStory(page, 'organisms-emptystate--empty');
  await expect(state.getByRole('heading', { level: 2 })).toHaveText('No Names');
  await expect(state.getByRole('button')).toHaveCount(0);

  await expect(state).toHaveAttribute('data-glyph', 'globe');
  await expect(state).toContainText('instead of its IP address');

  await openStory(page, 'organisms-emptystate--unmatched');
  await expect(state).toHaveAttribute('data-glyph', 'search');
  await expect(state.getByRole('heading')).toHaveText('No Matching Names');
  await expect(state).toContainText('“demo”');
  await expect(state.getByRole('button')).toHaveCount(0);

  await openStory(page, 'organisms-emptystate--unavailable');
  const retry = state.getByTestId('retry');
  await expect(retry).toHaveAccessibleName('Retry');
  await expect(retry).toBeEnabled();

  await openStory(page, 'organisms-emptystate--retrying');
  await expect(retry).toBeDisabled();
  await page.keyboard.press('Tab');
  await expect(retry).not.toBeFocused();
});
