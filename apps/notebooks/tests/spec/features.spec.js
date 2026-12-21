import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { setupNotebooks } from './setup.js';

featureTests(new URL('../../', import.meta.url), setupNotebooks);
