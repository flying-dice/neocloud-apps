import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { dnsApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), (_, screen) => dnsApi(screen.web?.scenario));
