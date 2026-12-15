import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the grid follows the rendered columns and keeps a single keyboard stop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, 'organisms-appgrid--home');
  const grid = page.getByTestId('home');
  const first = page.getByTestId('home-notes');
  await first.focus();
  await first.press('ArrowDown');
  const fourth = page.getByTestId('home-skills');
  await expect(fourth).toBeFocused();
  await expect(grid.locator('button[tabindex="0"]')).toHaveCount(1);
  await fourth.press('Enter');
  await expect(page.getByTestId('grid-launch')).toHaveText('skills keyboard');
  await page.setViewportSize({ width: 1120, height: 800 });
  await fourth.press('ArrowDown');
  await expect(page.getByTestId('home-terminal')).toBeFocused();
  await first.click();
  await expect(page.getByTestId('grid-launch')).toHaveText('notes pointer');
});

test('filtered and empty grids expose only matching launch targets', async ({ page }) => {
  await openStory(page, 'organisms-appgrid--filtered');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByTestId('home-projects')).toHaveAttribute('tabindex', '0');
  await openStory(page, 'organisms-appgrid--empty');
  await expect(page.getByTestId('home').getByRole('button')).toHaveCount(0);
});
