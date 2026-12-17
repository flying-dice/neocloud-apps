import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a detail heading accepts restored focus without adding a tab stop', async ({ page }) => {
  await openStory(page, 'atoms-itemheading--detail');
  const heading = page.getByTestId('item-title');
  await expect(heading).toHaveRole('heading');
  await expect(heading).toHaveAttribute('tabindex', '-1');
  await heading.focus();
  await expect(heading).toBeFocused();
});

test('row selection follows the pane layout and preserves a safe URL', async ({ page }) => {
  await openStory(page, 'molecules-itemrows--phone');
  const list = page.getByTestId('item-rows');
  await expect(list.getByTestId('item-row')).toHaveCount(2);
  await expect(list.locator('[aria-current]')).toHaveCount(0);
  await openStory(page, 'molecules-itemrows--split');
  const current = list.locator('[aria-current=true]');
  await expect(current).toHaveAccessibleName('Navigation');
  await expect(current).toHaveAccessibleDescription('Move between pages');
  await expect(current).toHaveAttribute('href', '/items/how%2Fto/');
});
