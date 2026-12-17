import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('item content pairs the selected summary with its source and explanation', async ({ page }) => {
  await openStory(page, 'organisms-itemcontent--overview');
  await expect(page.getByTestId('item-summary')).toContainText('sample collection');
  await expect(page.getByTestId('item-details')).toContainText('app/main.luau');
  await expect(page.getByTestId('item-body')).toContainText('sample records');
});

test('a long source path stays readable at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page, 'organisms-itemcontent--long-path');
  const path = page.getByTestId('item-details').getByText(/identifier\/main\.luau/);
  await expect(path).toBeVisible();
  const fits = await path.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight &&
    el.getBoundingClientRect().right <= innerWidth);
  expect(fits).toBe(true);
});
