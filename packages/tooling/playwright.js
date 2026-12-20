import { defineConfig } from '@playwright/test';

/**
 * The prototype spec check (prototype-spec/check.js): the app's own build, served by `vite preview`, checked screen by
 * screen against its SwiftUI prototype's spec in tests/spec. The API is answered by the app's fixtures, so no node is
 * needed. Chromium, for its safe-area override; the viewport comes from each screen's spec.
 *
 * On a Mac, Chromium composites on the GPU (Metal), as a person's browser does. Headless Chromium otherwise composites
 * with SwiftShader, which leaves some composited layers out of a `backdrop-filter`'s backdrop: a material then shows the
 * page through it unblurred (an action sheet showed the 'Force Terminate' row beneath it legibly), where Metal, Safari
 * and iOS blur it to a faint band. Elsewhere (CI's Linux runners) there is no GPU and SwiftShader stays.
 */
const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : [];

export function prototypeSpecConfig(overrides = {}) {
  const port = Number(process.env.SPEC_PORT || 6206);
  const baseURL = 'http://127.0.0.1:' + port;
  return defineConfig({
    testDir: './tests/spec',
    workers: 1,
    forbidOnly: true,
    reporter: [['list'], ['html', { open: 'never', outputFolder: 'build/spec-report' }]],
    outputDir: 'build/spec-results',
    use: { baseURL, browserName: 'chromium', deviceScaleFactor: 3, locale: 'en-GB', launchOptions: { args: gpu }, trace: 'retain-on-failure' },
    webServer: { command: 'vite preview --outDir build/public --host 127.0.0.1 --strictPort --port ' + port, url: baseURL },
    ...overrides,
  });
}
