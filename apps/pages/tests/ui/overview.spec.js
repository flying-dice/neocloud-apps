import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('a loopback port is actionable only on the hosting node', async ({ page }) => {
  const address = page.getByTestId('site-address');
  await openStory(page, 'organisms-siteoverview--remote');
  await expect(address).toHaveText('127.0.0.1:8081');
  await expect(page.getByRole('link')).toHaveCount(0);
  await expect(page.getByText('Loopback addresses open on the NeoCloud node.')).toBeVisible();
  await openStory(page, 'organisms-siteoverview--local');
  await expect(address).toHaveAttribute('href', 'http://127.0.0.1:8081/');
  await expect(address).toHaveAttribute('rel', 'noopener noreferrer');
});

test('shared and dedicated ports stay distinct while stale and disabled states are explicit', async ({ page }) => {
  await openStory(page, 'organisms-siteoverview--published');
  const links = page.getByTestId('site-address');
  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute('href', 'http://docs.example.test:8181/');
  await expect(links.last()).toHaveAttribute('href', 'http://work.example.test:8081/');
  await openStory(page, 'organisms-siteoverview--stale');
  await expect(page.getByTestId('site-status')).toContainText('Last known status');
  await openStory(page, 'organisms-siteoverview--disabled');
  await expect(page.getByTestId('site-status')).toContainText('Off');
  await expect(page.getByText('Addresses work once the site is on.')).toBeVisible();
});
