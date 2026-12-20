import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { containersApi } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype.
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    const scenario = new URLSearchParams(screen.web?.query ?? '').get('scenario') ?? '';
    // Two gestures the spec tools don't make as a finger does (a shared need): the leading swipe (`swipeRight`), which
    // they don't have, and a touch and hold (`longPress`), which they make with the mouse, where the kit's context menu
    // waits for a secondary click. Both are made here, after the other steps.
    const steps = screen.web?.steps ?? [];
    const gestures = steps.filter(step => step.swipeRight || step.longPress);
    await openScreen(page, { ...screen, web: { ...screen.web, steps: steps.filter(step => !gestures.includes(step)) } }, { api: containersApi(scenario) });
    for (const step of gestures) {
      if (step.swipeRight) await swipe(page, step.swipeRight.testid, 90);
      else await hold(page, step.longPress.testid);
    }
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
  });
}

/** A finger dragged sideways across a row, `dx` points (positive reveals its leading actions). */
async function swipe(page, testid, dx) {
  await page.getByTestId(testid).first().evaluate((row, dx) => {
    const box = row.getBoundingClientRect();
    const y = box.top + box.height / 2, x = dx < 0 ? box.right - 20 : box.left + 60;
    const event = (type, clientX) => new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, pointerType: 'touch', clientX, clientY: y });
    row.dispatchEvent(event('pointerdown', x));
    for (let step = 1; step <= 10; step++) window.dispatchEvent(event('pointermove', x + (dx * step) / 10));
    row.dispatchEvent(event('pointerup', x + dx));
  }, dx);
  await page.waitForTimeout(700);
}

/** A finger held on a row, then lifted. With nothing to offer it is a tap, as iOS selects the row on release. */
async function hold(page, testid) {
  const row = page.getByTestId(testid).first();
  const point = await row.evaluate(row => {
    const box = row.getBoundingClientRect();
    const event = type => new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, pointerType: 'touch',
      clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 });
    row.dispatchEvent(event('pointerdown'));
    window.__lift = () => row.dispatchEvent(event('pointerup'));
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__lift());
  if (!(await page.locator('nc-context-menu').count())) await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(700);
}
