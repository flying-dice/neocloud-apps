import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { prepareTerminal } from './fixtures.js';

// Terminal's features (tests/features), on the web build, against the same sample window as the UI spec.
featureTests(new URL('../../', import.meta.url), prepareTerminal);
