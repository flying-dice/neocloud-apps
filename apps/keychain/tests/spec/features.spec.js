import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { keychainApi, mockClipboard } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), async (page, screen) => {
  await mockClipboard(page);
  const api = keychainApi(screen.web?.fixture);
  if (screen.id !== 'failed') return api;
  // Replace the screen’s permanent api: "fail" with a single refusal so Try Again reaches a working node.
  screen.web = { ...screen.web, api: undefined };
  let failed = false;
  return (...args) => {
    if (failed) return api(...args);
    failed = true;
    return { status: 500, body: {} };
  };
});
