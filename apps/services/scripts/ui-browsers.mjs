// Install the browsers the Storybook UI suite drives (bun run ci:ui). A fresh CI runner also lacks their system
// libraries, so where CI=true (GitHub Actions, GitLab CI) this installs those too, which needs root. A local Linux
// host installs them once with npx playwright install-deps chromium webkit (README).
import { spawnSync } from 'node:child_process';

const deps = process.env.CI === 'true' ? ['--with-deps'] : [];
const args = ['install', ...deps, '--only-shell', 'chromium', 'webkit'];
const { status, error } = spawnSync('playwright', args, { stdio: 'inherit', shell: process.platform === 'win32' });
if (error) throw error;
process.exit(status ?? 1);
