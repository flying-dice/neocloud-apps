import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { notesApi } from './fixtures.js';

// Notes' features (tests/features), on the web build, against the same sample notes as the UI spec.
featureTests(new URL('../../', import.meta.url), (page, screen) => notesApi(prototypeNow(screen), screen.web?.api, { text: '' }));
