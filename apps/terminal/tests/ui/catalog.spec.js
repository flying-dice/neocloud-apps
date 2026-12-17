import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the catalog renders every example without browser errors', async ({ page, request }) => {
  const response = await request.get('/index.json');
  expect(response.ok()).toBeTruthy();
  const stories = Object.values((await response.json()).entries).filter(entry => entry.type === 'story');
  for (const group of ['Atoms', 'Molecules', 'Organisms']) {
    expect(stories.some(entry => entry.title.startsWith(group + '/')), group).toBeTruthy();
  }
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const { id } of stories) {
    await test.step(id, async () => {
      await openStory(page, id);
      const canvas = page.getByTestId('story-canvas');
      await expect(canvas.locator(':scope > *:visible').first()).toBeVisible();
      await expect(page.locator('body')).toHaveClass(/sb-show-main/);
      expect(errors).toEqual([]);
    });
  }
});
