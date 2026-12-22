import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { processesApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), (page, screen) => processesApi(screen.web?.query));
