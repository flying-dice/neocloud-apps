import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the catalog renders every example without browser errors', async ({ page, request }) => {
  const response = await request.get('/index.json');
  expect(response.ok()).toBeTruthy();
  const stories = Object.values((await response.json()).entries).filter(entry => entry.type === 'story');
  for (const group of ['Atoms', 'Molecules']) {
    expect(stories.some(entry => entry.title.startsWith(group + '/')), group).toBeTruthy();
  }
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const { id } of stories) {
    await test.step(id, async () => {
      await openStory(page, id);
      const canvas = page.getByTestId('story-canvas');
      await expect(canvas.locator(':scope > *').first()).toBeVisible();
      await expect(page.locator('body')).toHaveClass(/sb-show-main/);
      // A story that embeds the app (the Screens pairs) is done only when every frame has rendered: moving on while one
      // still loads cancels Storybook's own requests, which it does not catch.
      await expect.poll(async () => {
        for (const frame of page.frames().slice(1)) {
          const done = await frame.evaluate(() => document.readyState === 'complete'
            && !!document.querySelector('#storybook-root > *')).catch(() => false);
          if (!done) return false;
        }
        return true;
      }).toBe(true);
      expect(errors).toEqual([]);
    });
  }
});
