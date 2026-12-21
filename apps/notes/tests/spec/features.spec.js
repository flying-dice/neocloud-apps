import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { setupNotes } from './setup.js';

featureTests(new URL('../../', import.meta.url), setupNotes);
