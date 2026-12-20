import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { keychainApi } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype.
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page, context }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    // Copying needs the clipboard, as on the device.
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openScreen(page, screen, { api: keychainApi(screen.web?.fixture) });
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
  });
}
