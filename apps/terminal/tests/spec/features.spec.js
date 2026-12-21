import { test, expect } from '@playwright/test';
import { openScreen, prototypeNow } from '@neocloud/tooling/prototype-spec';
import { featureScenarios, featureStep } from '@neocloud/tooling/prototype-features';
import { terminalFixtures } from './fixtures.js';

// Terminal's features (tests/features), on the web build: each scenario the prototype has passed as written
// (bun run features:prototype), played as a person would, against the same sample window as the UI spec.
for (const scenario of featureScenarios(new URL('../../', import.meta.url))) {
  test(`${scenario.feature} › ${scenario.name}`, async ({ page }) => {
    expect(scenario.prototype, scenario.prototype === 'failed'
      ? `It fails on the prototype: ${scenario.failure}. The design comes first: make it pass there (bun run features:prototype).`
      : 'It has not run on the prototype as written: bun run features:prototype.').toBe('passed');
    const { screen } = scenario;
    const { api, sample, paste } = terminalFixtures(screen.web?.query, prototypeNow(screen));
    await page.addInitScript(({ sample, paste }) => {
      if (sample) window.terminalSample = sample;
      if (paste) Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => paste, writeText: async () => {} } });
    }, { sample, paste });
    await openScreen(page, screen, { api });
    for (const step of scenario.steps) await test.step(step.text, () => featureStep(page, step));
  });
}
