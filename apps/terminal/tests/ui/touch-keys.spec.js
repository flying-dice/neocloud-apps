import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('touches preserve terminal input focus and expose the held modifier', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, 'molecules-touchkeybar--running');
  const input = page.getByTestId('input-probe');
  const ctrl = page.getByTestId('terminal-key-ctrl');
  const keys = page.getByTestId('terminal-keys').getByRole('button');
  await expect(keys).toHaveCount(7);
  await input.focus();
  await ctrl.click();
  await expect(ctrl).toHaveAccessibleName('Ctrl, on for next key');
  await expect(ctrl).toHaveAttribute('aria-pressed', 'true');
  await expect(input).toBeFocused();
  await page.getByTestId('terminal-key-up').click();
  await expect(page.getByTestId('last-key')).toHaveText('up');
  await expect(ctrl).toHaveAttribute('aria-pressed', 'false');
  await expect(input).toBeFocused();
  for (const key of await keys.all()) {
    const box = await key.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
});

test('an ended session hides its touch keys', async ({ page }) => {
  await openStory(page, 'molecules-touchkeybar--ended');
  const bar = page.getByTestId('terminal-keys');
  await expect(bar).toHaveCount(1);
  await expect(bar).toBeHidden();
});
