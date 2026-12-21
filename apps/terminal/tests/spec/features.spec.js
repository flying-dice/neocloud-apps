import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { terminalFixtures } from './fixtures.js';

// Terminal's features (tests/features), on the web build, against the same sample window as the UI spec.
featureTests(new URL('../../', import.meta.url), async (page, screen) => {
  const { api, sample, paste } = terminalFixtures(screen.web?.query, prototypeNow(screen));
  await page.addInitScript(({ sample, paste }) => {
    if (sample) window.terminalSample = sample;
    if (paste) Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => paste, writeText: async () => {} } });
  }, { sample, paste });
  return api;
});
