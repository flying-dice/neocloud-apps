import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a pending toggle leaves the other task available and selection unchanged', async ({ page }) => {
  await openStory(page, 'organisms-todolist--pending');
  await expect(page.getByTestId('todos-completion-9')).toBeDisabled();
  await expect(page.getByTestId('todos-completion-11')).toBeEnabled();
  await expect(page.getByTestId('todos-open-11')).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('todos-open-9')).toHaveAccessibleName(/Personal, Overdue/);
});

test('folder context and overdue labels follow scope and completion', async ({ page }) => {
  const task = page.getByTestId('todos-open-9');
  await openStory(page, 'organisms-todolist--personal');
  await expect(task).toHaveAccessibleName(/^Send the deposit, Overdue/);
  await openStory(page, 'organisms-todolist--completed');
  await expect(task).toHaveAccessibleName(/Personal, .*completed/);
  await expect(task).not.toHaveAccessibleName(/Overdue/);
  await expect(page.getByTestId('todos-completion-9')).toBeChecked();
  await openStory(page, 'organisms-todolist--loading');
  await expect(page.getByTestId('todos-loading-row')).toHaveCount(3);
  await expect(page.getByRole('checkbox')).toHaveCount(0);
});
