import { defineConfig } from '@playwright/test';

// The Storybook UI test config every NeoCloud app shares. Each app's playwright.config.js calls this from its own
// folder, so testDir and the .storybook/vite.config.js path resolve against that app.
export function playwrightConfig(overrides = {}) {
  // Each checkout can run independently. Never attach to a different app's server.
  const port = Number(process.env.STORY_PORT || 6106);
  const baseURL = 'http://127.0.0.1:' + port;
  return defineConfig({
    testDir: './tests/ui',
    workers: 1,
    forbidOnly: true,
    use: { baseURL, trace: 'retain-on-failure' },
    projects: [
      { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 1280, height: 900 } } },
      { name: 'webkit', use: { browserName: 'webkit', viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, colorScheme: 'dark' } },
    ],
    webServer: {
      command: 'vite preview --config .storybook/vite.config.js --outDir build/storybook --host 127.0.0.1 --strictPort --port ' + port,
      url: baseURL + '/index.json',
    },
    ...overrides,
  });
}
