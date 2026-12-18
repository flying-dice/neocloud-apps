import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('split view marks the active registration and keeps Info separate', async ({ page }) => {
  await openStory(page, 'organisms-agentdirectory--registry');
  await expect(page.getByTestId('agents-row-11')).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('agents-info-11')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('agents-add')).toBeVisible();
  await expect(page.getByTestId('agents-no-chats')).toBeVisible();
});

test('phone delegates Add to its toolbar and leaves the list unselected', async ({ page }) => {
  await openStory(page, 'organisms-agentdirectory--phone');
  const registrations = page.getByRole('region', { name: 'Registered' });
  await expect(registrations.getByRole('heading', { name: 'Registered' })).toBeVisible();
  await expect(registrations.getByRole('list', { name: 'Registered' })).toHaveAttribute('data-testid', 'agents-list');
  await expect(page.getByRole('region', { name: 'Chats' })).toBeVisible();
  await expect(page.getByTestId('agents-chat-6')).toHaveAccessibleName(/Release checklist, Release Assistant/);
  await expect(page.getByTestId('agents-add')).toHaveCount(0);
  await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
});

test('a chat keeps its identity and selection after its agent is removed', async ({ page }) => {
  await openStory(page, 'organisms-agentdirectory--removed-agent');
  const chat = page.getByTestId('agents-chat-7');
  await expect(chat).toHaveAccessibleName(/Deployment, Removed agent/);
  await expect(chat).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('agents-no-chats')).toHaveCount(0);
});

test('the container cube marks the agent kind in both appearances, in the system secondary colour', async ({ page }) => {
  for (const [colorScheme, color] of [['light', 'rgb(108, 108, 112)'], ['dark', 'rgb(174, 174, 178)']]) {
    await page.emulateMedia({ colorScheme });
    await openStory(page, 'atoms-agenttile--container');
    const tile = page.getByTestId('agent-tile-11');
    await expect(tile).toHaveAttribute('data-glyph', 'cube');
    await expect(tile).toHaveCSS('color', color);
  }
});

test('an agent with a picture shows it on its tile instead of the kind glyph', async ({ page }) => {
  await openStory(page, 'atoms-agenttile--picture');
  const image = page.getByTestId('agent-tile-11').locator('img');
  await expect(image).toBeVisible();
  expect(await image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
});
