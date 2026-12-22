import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { assistantsApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), () => assistantsApi());
