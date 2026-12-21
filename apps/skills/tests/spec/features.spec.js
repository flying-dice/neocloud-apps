import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { skillsApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), async (page, screen) => {
  if (screen.id === 'file-menu') await page.context().grantPermissions(['clipboard-write']);
  // The failed screen normally refuses every request. Allow the manual retry through.
  if (screen.id === 'failed') {
    screen.web = { ...screen.web, api: undefined, fixture: 'fail-once' };
  }
  return skillsApi(screen.web?.fixture);
});
