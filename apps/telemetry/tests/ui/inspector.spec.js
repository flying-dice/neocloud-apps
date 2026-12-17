import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('the selected log shows its writer and UTC time while trace metadata follows permissions', async ({ page }) => {
  const facts = page.getByTestId('log-facts');
  const trace = page.getByRole('button', { name: 'Show Trace' });
  await openStory(page, 'organisms-loginspector--linked');
  await expect(facts).toContainText('pages');
  await expect(facts).toContainText('116ae853c8a844e7');
  await expect(page.getByTestId('log-timestamp')).toHaveText('2026-01-01 00:00:00.125 UTC');
  await expect(trace).toBeVisible();
  await openStory(page, 'organisms-loginspector--logs-only');
  await expect(facts).toContainText('pages');
  await expect(facts).not.toContainText('116ae853c8a844e7');
  await expect(facts).not.toContainText('9a51ad94');
  await expect(trace).toHaveCount(0);
});

test('an unlinked record differs from a trace that has expired', async ({ page }) => {
  await openStory(page, 'organisms-loginspector--outside-call');
  await expect(page.getByTestId('no-trace')).toContainText('outside any call');
  await expect(page.getByTestId('show-trace')).toHaveCount(0);
  await openStory(page, 'organisms-loginspector--expired');
  await expect(page.getByRole('status')).toHaveText('This trace is no longer available.');
  await expect(page.getByTestId('show-trace')).toBeVisible();
});
