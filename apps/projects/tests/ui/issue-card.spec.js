import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('an issue can open or request its move menu independently of dragging', async ({ page }) => {
  await openStory(page, 'molecules-issuecard--bug');
  const card = page.getByTestId('issue-card-WEB-1');
  const link = page.getByTestId('open-issue-WEB-1');
  const action = page.getByTestId('issue-action');
  await expect(card).toHaveAttribute('draggable', 'true');
  await expect(link).toHaveAccessibleName('WEB-1, Fix the footer links, High, Bug, To Do');
  await expect(link.getByTestId('issue-priority-WEB-1')).toContainText('High');
  await expect(link.getByTestId('issue-type-WEB-1')).toContainText('Bug');
  await link.press('Shift+F10');
  await expect(action).toHaveText('Menu WEB-1');
  await link.click();
  await expect(action).toHaveText('Open WEB-1');
});

test('the moving card remains visible at its origin', async ({ page }) => {
  await openStory(page, 'molecules-issuecard--moving');
  await expect(page.getByTestId('issue-card-WEB-1')).toHaveCSS('opacity', '0.5');
});
