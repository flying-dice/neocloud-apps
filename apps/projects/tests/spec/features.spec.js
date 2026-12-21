import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { projectsApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), (page, screen) => {
  const api = projectsApi(prototypeNow(screen), screen.web?.fixtures);
  if (screen.id !== 'page-stale') return api;
  // Deliver the remote write on the first refresh after the screen's final fill.
  const draft = screen.web.steps.at(-1).fill.text;
  let delivered = false;
  return async (method, path, body) => {
    if (!delivered && method === 'GET' && await page.getByTestId('page-body').evaluateAll(fields => fields[0]?.value) === draft) {
      api.afterSteps();
      delivered = true;
    }
    return api(method, path, body);
  };
});
