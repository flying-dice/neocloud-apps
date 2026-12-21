import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { chatsApi } from './fixtures.js';

// Chats' features (tests/features), on the web build, against the same sample chats as the UI spec.
featureTests(new URL('../../', import.meta.url), (page, screen) => chatsApi(prototypeNow(screen)));
