import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the properties card exposes metadata, tag buttons and distinct file identities', async ({ page }) => {
  await openStory(page, 'organisms-skillproperties--keyboard');
  const properties = page.getByTestId('skill-properties');
  await expect(properties).toContainText('v1.2.0');
  await expect(properties).toContainText('Editors');
  const tag = properties.getByRole('button', { name: 'Show writing' });
  await tag.focus();
  await expect(tag).toBeFocused();
  await expect(page.getByTestId('skill-file-7')).toHaveAccessibleName('Open examples/intro.md');
  await expect(page.getByTestId('skill-file-8')).toHaveAccessibleName('Open templates/intro.md');
});

test('missing metadata and long paths remain understandable on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openStory(page, 'organisms-skillproperties--no-metadata');
  await expect(page.getByTestId('skill-properties')).toContainText('There is no front matter');
  await expect(page.getByTestId('skill-files')).toContainText('No files');
  await openStory(page, 'organisms-skillproperties--long-path');
  await expect(page.getByTestId('skill-file-14')).toHaveAccessibleName(/Open templates.*introduction.md/);
  expect(await page.getByTestId('story-canvas').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
