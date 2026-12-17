import { expect, test } from '@playwright/test';
import { openStory } from './story.js';

test('continuing a result updates the caption, active operation and entry together', async ({ page }) => {
  await openStory(page, 'organisms-calculatorpanel--completed');
  const panel = page.getByTestId('calculator-panel');
  const result = panel.getByTestId('calculator-result');
  const multiply = panel.getByTestId('calculator-key-op-multiply');
  await expect(result).toHaveText('14');
  await multiply.click();
  await expect(panel.getByTestId('calculator-caption')).toHaveAccessibleName('Calculation 14 ×');
  await expect(multiply).toHaveAttribute('aria-pressed', 'true');
  await panel.getByTestId('calculator-key-digit-9').press('Space');
  await expect(result).toHaveText('9');
  await expect(multiply).toHaveAttribute('aria-pressed', 'false');
  await expect(panel.getByTestId('calculator-key-clear')).toHaveAccessibleName('Clear entry');
});

test('clearing an error restores the polite result and resets the caption', async ({ page }) => {
  await openStory(page, 'organisms-calculatorpanel--failed');
  const result = page.getByRole('status', { name: 'Result' });
  await expect(result).toHaveText('Division by zero');
  await page.getByTestId('calculator-key-clear').click();
  await expect(result).toHaveText('0');
  await expect(result).toHaveAttribute('aria-live', 'polite');
  await expect(page.getByTestId('calculator-caption')).toHaveText('');
});

test('only relative percentages need a backend request in the preview', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    if (request.url().includes('/api/calculate')) requests.push(request.url());
  });
  await openStory(page, 'organisms-calculatorpanel--ready');
  const result = page.getByTestId('calculator-result');
  const request = page.getByTestId('preview-request');
  const press = key => page.getByTestId('calculator-key-' + key).click();
  await press('digit-5');
  await press('digit-0');
  await press('percent');
  await expect(result).toHaveText('0.5');
  await expect(request).toBeEmpty();
  await press('op-plus');
  await press('digit-1');
  await press('digit-0');
  await press('percent');
  await expect(request).toHaveText('percent');
  await expect(result).toHaveText('10');
  expect(requests).toEqual([]);
});
