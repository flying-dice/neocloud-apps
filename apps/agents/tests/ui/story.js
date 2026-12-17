import { expect } from '@playwright/test';

/** Open a production component directly in the canvas, without the Storybook manager. */
export async function openStory(page, id) {
  await page.goto('/iframe.html?viewMode=story&id=' + encodeURIComponent(id));
  await expect(page.getByTestId('story-canvas')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
