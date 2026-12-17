import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('lanes retain priority order, creation order, counts and empty states', async ({ page }) => {
  await openStory(page, 'organisms-issueboard--in-progress');
  const lane = page.getByTestId('lane-todo');
  await expect(lane.getByRole('button')).toHaveText([/WEB-2/, /WEB-3/, /WEB-1/]);
  await expect(lane.getByTestId('count-todo')).toHaveText('3');
  await expect(page.getByTestId('count-doing')).toHaveText('1');
  await expect(page.getByTestId('lane-done')).toContainText('No Issues');
  await openStory(page, 'organisms-issueboard--empty');
  await expect(page.getByText('No Issues')).toHaveCount(3);
});

test('only the board scrolls horizontally on a phone and the drag target stays distinct', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, 'organisms-issueboard--moving');
  const board = page.getByTestId('project-board');
  await expect(page.getByTestId('issue-card-WEB-2')).toHaveClass(/pj-dragging/);
  await expect(page.getByTestId('lane-doing')).toHaveClass(/pj-target/);
  expect(await board.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.getByTestId('story-canvas').evaluate(el => el.scrollWidth === el.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(() => board.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
