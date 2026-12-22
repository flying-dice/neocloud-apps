import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { stubFrames, registry } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), async (page, screen) => {
  if (screen.id !== 'home') throw new Error('Unknown launcher screen ' + screen.id);
  await stubFrames(page);
  const entries = registry();
  return (method, path) => method === 'GET' && path === 'apps' ? entries : undefined;
});
