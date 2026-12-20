import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeNow, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { terminalFixtures } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype.
//
// The page is handed the shells its sample window holds (fixtures.js) and, on the paste screen, the clipboard's text.
// A screen whose web steps swipe a row (`{ swipe: { testid }, dx }`: a drag of dx points across it, as a finger opens
// its swipe actions) is opened with no steps and its steps run here: the shared checker has no swipe step yet.
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    const { api, sample, paste } = terminalFixtures(screen.web?.query, prototypeNow(screen));
    await page.addInitScript(({ sample, paste }) => {
      if (sample) window.terminalSample = sample;
      if (paste) Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => paste, writeText: async () => {} } });
    }, { sample, paste });
    const steps = screen.web?.steps ?? [];
    const swipes = steps.some(step => step.swipe);
    await openScreen(page, swipes ? { ...screen, web: { ...screen.web, steps: [] } } : screen, { api });
    if (swipes) for (const step of steps) { await run(page, step); await page.waitForTimeout(700); }
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
  });
}

const target = (page, spec) => (spec.testid ? page.getByTestId(spec.testid) : page.getByRole(spec.role, { name: spec.name, exact: true })).first();

/** A swipe (a drag across the row, in steps, as a finger moves) or a click. */
async function run(page, step) {
  if (step.click) return target(page, step.click).click();
  if (!step.swipe) throw new Error('Unknown step: ' + JSON.stringify(step));
  const box = await target(page, step.swipe).boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + step.dx, y, { steps: 10 });
  await page.mouse.up();
}
