import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('unknown artwork falls back to the app glyph', async ({ page }) => {
  await openStory(page, 'atoms-appglyph--unknown');
  await expect(page.getByTestId('app-glyph').locator('[data-glyph]')).toHaveAttribute('data-glyph', 'app');
});

test('the tile preserves activation origin and its place in the tab order', async ({ page }) => {
  await openStory(page, 'molecules-apptile--active');
  const notes = page.getByTestId('home-notes');
  const result = page.getByTestId('last-action');
  await expect(notes).toHaveAccessibleName('Notes');
  await expect(notes).toHaveAttribute('tabindex', '0');
  await notes.press('Enter');
  await expect(result).toHaveText('notes keyboard');
  await notes.click();
  await expect(result).toHaveText('notes pointer');
  await openStory(page, 'molecules-apptile--inactive');
  await expect(notes).toHaveAttribute('tabindex', '-1');
});

test('phone actions use the shell system type and replace desktop layout choices', async ({ page }) => {
  await openStory(page, 'organisms-windowactions--phone');
  const menu = page.getByTestId('window-actions');
  await expect(menu).toHaveAccessibleName('Notes multitasking');
  await expect(menu.getByRole('menuitem')).toHaveCount(3);
  await expect(menu.getByRole('menuitemradio')).toHaveCount(0);
  const home = menu.getByTestId('window-action-home');
  await expect(home).toHaveAccessibleName('Home Screen');
  const label = home.getByText('Home Screen', { exact: true });
  const symbol = await home.locator('.item-media').boundingBox();
  expect(symbol.x + symbol.width).toBeLessThanOrEqual((await label.boundingBox()).x);
  expect((await home.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(label).toHaveCSS('font-size', '17px');
  await expect(label).toHaveCSS('font-family', /system-ui|-apple-system/);
  await home.click();
  await expect(page.getByTestId('last-action')).toHaveText('home');

  await openStory(page, 'organisms-windowactions--desktop');
  await expect(home).toHaveCount(0);
  await expect(menu.getByRole('menuitemradio', { checked: true })).toHaveAccessibleName('Split View Left');
  await menu.getByTestId('window-layout-right').click();
  await expect(page.getByTestId('last-action')).toHaveText('right');
});
