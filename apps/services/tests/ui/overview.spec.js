import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the inspector locks both native actions while a change is pending', async ({ page }) => {
  await openStory(page, 'organisms-serviceoverview--waiting');
  await expect(page.getByTestId('service-header')).toContainText('Waiting for the operating system');
  for (const name of ['Stop', 'Restart']) {
    const action = page.getByRole('button', { name, exact: true });
    await expect(action).toBeDisabled();
    await action.focus();
    await expect(action).not.toBeFocused();
  }
  await openStory(page, 'organisms-serviceoverview--stopped');
  await expect(page.getByTestId('action-toggle')).toHaveAccessibleName('Start');
  await expect(page.getByTestId('action-toggle')).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveText('Start timed out.');
});

test('read-only and unreadable units show the reason without control actions', async ({ page }) => {
  await openStory(page, 'organisms-serviceoverview--read-only');
  await expect(page.getByTestId('detail-message')).toHaveText('Showing the last reading.');
  await expect(page.getByTestId('actions')).toHaveCount(0);
  await openStory(page, 'organisms-serviceoverview--unreadable');
  await expect(page.getByTestId('service-header')).toContainText('Reading refused.');
  await expect(page.getByTestId('detail-state')).toContainText('Unknown');
  await expect(page.getByTestId('actions')).toHaveCount(0);
});

test('the filled Start label remains readable in both appearances', async ({ page }) => {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    // Measure the resting state, independently of the click animation in the Stopped story.
    await openStory(page, 'organisms-serviceoverview--ready-to-start');
    await expect(page.locator('html.dark')).toHaveCount(colorScheme === 'dark' ? 1 : 0);
    const contrast = await page.getByTestId('action-toggle').evaluate(button => {
      const luminance = color => {
        const [r, g, b] = color.match(/\d+/g).map(value => {
          const c = Number(value) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return r * 0.2126 + g * 0.7152 + b * 0.0722;
      };
      const style = getComputedStyle(button);
      const ink = luminance(style.color);
      const fill = luminance(style.backgroundColor);
      return (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05);
    });
    expect(contrast, colorScheme).toBeGreaterThanOrEqual(4.5);
  }
});
