import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeNow, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { servicesApi } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype. A
// screen's `web.fixture` names the API answer it needs (fixtures.js).
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    await openScreen(page, screen, { api: servicesApi(prototypeNow(screen), screen.web?.fixture) });
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
  });
}
