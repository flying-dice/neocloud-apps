import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a compact skill row opens its reader with accurate bundle metadata', async ({ page }) => {
  await openStory(page, 'molecules-skillrow--phone');
  const row = page.getByTestId('skills-row-16');
  await expect(row.getByTestId('skill-tile-16')).toContainText('doc_text');
  await expect(row).toContainText('writing · release');
  await expect(row.locator('.item-after')).toHaveText('v1.2.0');
  await expect(row.locator('.item-subtitle')).toContainText('1 file');
  await expect(row).toHaveAttribute('aria-current', 'false');
  await row.click();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('skill-destination')).toHaveText('Open reader');
});

test('wide selection updates the adjacent pane and excludes SKILL.md from file totals', async ({ page }) => {
  await openStory(page, 'molecules-skillrow--wide');
  const row = page.getByTestId('skills-row-17');
  await expect(row).toContainText('No files');
  await row.click();
  await expect(page.getByTestId('skill-destination')).toHaveText('Update pane');
});

test('a supporting file uses the document symbol regardless of bundle tags', async ({ page }) => {
  const tile = page.getByTestId('skill-hero-31');
  await openStory(page, 'atoms-skilltile--quality');
  await expect(tile).toContainText('doc_text_search');
  await openStory(page, 'atoms-skilltile--supporting-file');
  await expect(tile).toHaveText('doc_text');
});
