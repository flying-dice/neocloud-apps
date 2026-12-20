import { test, expect } from '@playwright/test';
import { compareWithPrototype, describeReport, openScreen, prototypeNow, prototypeScreens, saveReport } from '@neocloud/tooling/prototype-spec';
import { notesApi } from './fixtures.js';

// Every screen of the SwiftUI prototype (requirements/prototype/spec), checked on the web build: each control and text
// the prototype shows, in the same place and size. `bun run spec:extract` refreshes the specs from the prototype.
for (const screen of prototypeScreens(new URL('../../', import.meta.url))) {
  test(screen.id, async ({ page }, info) => {
    test.skip(!screen.spec, 'No spec captured for this screen yet (bun run spec:extract).');
    // The search's words travel in the query string, which openScreen leaves off the path it hands the fixtures: they
    // are read from each request as it goes out.
    const query = { text: '' };
    page.on('request', request => { const url = new URL(request.url()); if (url.pathname.endsWith('/api/search')) query.text = url.searchParams.get('q') ?? ''; });
    await openScreen(page, screen, { api: notesApi(prototypeNow(screen), screen.web?.api, query) });
    const report = await compareWithPrototype(page, screen);
    await saveReport(page, report, new URL('../../build/spec/', import.meta.url));
    await info.attach('prototype.png', { path: screen.screenshot, contentType: 'image/png' });
    expect.soft(report.failures, describeReport(report)).toEqual([]);
  });
}
