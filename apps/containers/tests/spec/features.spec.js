import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { containersApi } from './fixtures.js';

// Containers' features (tests/features), on the web build, against the same sample Docker as the UI spec.
featureTests(new URL('../../', import.meta.url), (page, screen) => containersApi(new URLSearchParams(screen.web?.query ?? '').get('scenario') ?? ''));
