// An app's features on its web build, in Playwright: one test per scenario the prototype has passed as written
// (bun run features:prototype), played as a person would, against the app's sample data. Each app's
// tests/spec/features.spec.js is one call, which says how its sample data answers a screen.
import { test, expect } from '@playwright/test';
import { openScreen } from '../prototype-spec/check.js';
import { featureScenarios, featureStep } from './features.js';

/**
 * Registers the app's feature tests. `setup(page, screen)` prepares the page for the scenario's first screen (an init
 * script, say) and returns the `api` that answers the app's requests, as openScreen takes it.
 */
export function featureTests(appDir, setup) {
  for (const scenario of featureScenarios(appDir)) {
    test(`${scenario.feature} › ${scenario.name}`, async ({ page }) => {
      expect(scenario.prototype, scenario.prototype === 'failed'
        ? `It fails on the prototype: ${scenario.failure}. The design comes first: make it pass there (bun run features:prototype).`
        : 'It has not run on the prototype as written: bun run features:prototype.').toBe('passed');
      const api = await setup(page, scenario.screen);
      await openScreen(page, scenario.screen, { api });
      for (const step of scenario.steps) await test.step(step.text, () => featureStep(page, step));
    });
  }
}
