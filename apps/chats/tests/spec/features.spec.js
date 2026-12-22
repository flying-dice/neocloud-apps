import { prototypeNow } from '@neocloud/tooling/prototype-spec';
import { featureTests } from '@neocloud/tooling/prototype-features/playwright';
import { chatsApi } from './fixtures.js';

// Chats' features (tests/features), on the web build, against the same sample chats as the UI spec.
featureTests(new URL('../../', import.meta.url), (page, screen) => {
  const api = chatsApi(prototypeNow(screen));
  if (screen.id === 'plus-menu') {
    // Match the prototype's sample attachment without reading a file from disk.
    page.on('filechooser', chooser => chooser.setFiles({ name: 'screenshot.png', mimeType: 'text/plain', buffer: Buffer.from('sample') }));
  }
  if (screen.id !== 'failed') return api;
  // The visual capture uses a permanent outage. Only fail the initial load for Retry.
  screen.web = { ...screen.web, api: undefined };
  let failed = false;
  return (method, path, body) => {
    if (path === 'agents' && !failed) {
      failed = true;
      return { status: 500, body: { error: 'The node didn’t answer.' } };
    }
    return api(method, path, body);
  };
});
