import { defineConfig } from '@playwright/test';

/**
 * The prototype spec check (prototype-spec/check.js): the app's own build, served by `vite preview`, checked screen by
 * screen against its SwiftUI prototype's spec in tests/spec. The API is answered by the app's fixtures, so no node is
 * needed. Chromium, for its safe-area override; the viewport comes from each screen's spec.
 */
export function prototypeSpecConfig(overrides = {}) {
  const port = Number(process.env.SPEC_PORT || 6206);
  const baseURL = 'http://127.0.0.1:' + port;
  return defineConfig({
    testDir: './tests/spec',
    workers: 1,
    forbidOnly: true,
    reporter: [['list'], ['html', { open: 'never', outputFolder: 'build/spec-report' }]],
    outputDir: 'build/spec-results',
    use: { baseURL, browserName: 'chromium', deviceScaleFactor: 3, locale: 'en-GB', trace: 'retain-on-failure' },
    webServer: { command: 'vite preview --outDir build/public --host 127.0.0.1 --strictPort --port ' + port, url: baseURL },
    ...overrides,
  });
}
