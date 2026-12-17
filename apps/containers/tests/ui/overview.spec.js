import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a scoped inspector shows the reading and withholds lifecycle actions', async ({ page }) => {
  await openStory(page, 'organisms-containeroverview--read-only');
  await expect(page.getByTestId('container-header')).toContainText('shop-api:2.3');
  await expect(page.getByTestId('read-only-note')).toContainText('read-only');
  await expect(page.getByTestId('actions')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
  await openStory(page, 'organisms-containeroverview--no-restart');
  await expect(page.getByTestId('action-toggle')).toHaveAccessibleName('Stop');
  await expect(page.getByTestId('action-restart')).toHaveCount(0);
});

test('stopped and pending containers have different recovery options', async ({ page }) => {
  const toggle = page.getByTestId('action-toggle');
  const restart = page.getByTestId('action-restart');
  await openStory(page, 'organisms-containeroverview--running');
  await expect(page.getByTestId('detail-stack')).toHaveText('Shop');
  await expect(restart).toBeEnabled();
  await openStory(page, 'organisms-containeroverview--stopped');
  await expect(page.getByRole('alert')).toHaveText('Start timed out.');
  await expect(toggle).toHaveAccessibleName('Start');
  await expect(toggle).toBeEnabled();
  await expect(restart).toBeDisabled();
  await openStory(page, 'organisms-containeroverview--pending');
  await expect(toggle).toBeDisabled();
  await expect(restart).toBeDisabled();
});
