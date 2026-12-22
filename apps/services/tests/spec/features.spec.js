import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { servicesApi } from './fixtures.js';

featureTests(new URL('../../', import.meta.url), (page, screen) => servicesApi(prototypeNow(screen), screen.web?.fixture));
