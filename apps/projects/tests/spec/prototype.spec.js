import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeNow, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { projectsApi } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype.
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    const api = projectsApi(prototypeNow(screen), screen.web?.fixtures);
    await openScreen(page, screen, { api });
    // What an agent did while the person typed (story 021) arrives with the app's next refresh, within a second.
    if (screen.web?.fixtures?.startsWith('agent-') || screen.web?.fixtures?.endsWith('-deleted')) {
      api.afterSteps();
      await page.waitForTimeout(1600);
    }
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
    // The prototype gives a menu row's button the whole row's frame, so the comparison above can't see where its label
    // starts. iOS 18: when a row of a menu has a checkmark, every row of every group leaves its column, so all titles
    // share one leading edge.
    if (screen.spec.tokens.some((t) => t.identifier === 'checkmark')) {
      const starts = await page.locator('nc-menu').evaluateAll((menus) => menus.flatMap((m) =>
        [...(m.shadowRoot?.querySelectorAll('.row > .text') ?? [])].map((t) => Math.round(t.getBoundingClientRect().left * 3) / 3)));
      if (starts.length) expect.soft(new Set(starts).size, `menu titles start at ${starts.join(', ')}`).toBe(1);
    }
  });
}
