import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { pagesApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), (_, screen) => pagesApi(screen.web?.api));
