import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

test('clear announces the operation it will perform', async ({ page }) => {
  await openStory(page, 'atoms-calculatorkey--all-clear');
  const key = page.getByTestId('calculator-key-clear');
  await expect(key).toHaveAccessibleName('All clear');
  await expect(key).toHaveText('AC');
  await openStory(page, 'atoms-calculatorkey--clear-entry');
  await expect(key).toHaveAccessibleName('Clear entry');
  await expect(key).toHaveText('C');
});

test('one pending operator and twenty keyboard-accessible actions', async ({ page }) => {
  await openStory(page, 'molecules-keypad--multiplying');
  const keypad = page.getByTestId('calculator-keypad');
  await expect(keypad.getByRole('button')).toHaveCount(20);
  await expect(keypad.getByRole('button', { pressed: true })).toHaveAccessibleName('Multiply');
  const key = page.getByTestId('calculator-key-op-multiply');
  await key.press('Space');
  await expect(page.getByTestId('key-event')).toHaveText('op ×');
  await page.getByTestId('calculator-key-digit-9').click();
  await expect(page.getByTestId('key-event')).toHaveText('digit 9');
});
