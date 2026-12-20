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
  });
}
