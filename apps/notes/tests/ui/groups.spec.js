import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('ordered sections keep the selected note and its folder context', async ({ page }) => {
  await openStory(page, 'organisms-notegroups--all-notes');
  const sections = page.getByTestId('note-group');
  await expect(sections).toHaveCount(2);
  await expect(sections.first()).toHaveAccessibleName('Pinned');
  await expect(sections.last()).toHaveAccessibleName('Today');
  await expect(page.getByTestId('notes-note-42')).toHaveAccessibleName(/Yesterday.*in Work, pinned/);
  await expect(page.getByTestId('notes-note-56')).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('notes-note-56')).toHaveAccessibleName(/09:41.*in Studio/);
});

test('a single folder shows each time once and omits the repeated folder', async ({ page }) => {
  await openStory(page, 'organisms-notegroups--single-folder');
  await expect(page.getByTestId('note-group')).toHaveCount(1);
  const row = page.getByTestId('notes-note-56');
  await expect(row).toHaveAccessibleName('Agenda, 09:41, Review sketches');
  await expect(row.getByTestId('notes-time-56')).toHaveCount(1);
});

test('only completed horizontal swipes on active notes open the targeted menu', async ({ page }) => {
  const row = page.getByTestId('notes-note-56');
  const target = page.getByTestId('group-menu-target');
  async function swipe(y, cancel = false) {
    const touch = { pointerType: 'touch', pointerId: 12 };
    await row.dispatchEvent('pointerdown', { ...touch, clientX: 180, clientY: 90 });
    if (cancel) await row.dispatchEvent('pointercancel', touch);
    await row.dispatchEvent('pointerup', { ...touch, clientX: 60, clientY: y });
  }
  await openStory(page, 'organisms-notegroups--all-notes');
  await swipe(200);
  await swipe(90, true);
  await expect(target).toHaveCount(0);
  await swipe(90);
  await expect(target).toHaveText('56');
  await openStory(page, 'organisms-notegroups--recently-deleted');
  await swipe(90);
  await expect(target).toHaveCount(0);
});
