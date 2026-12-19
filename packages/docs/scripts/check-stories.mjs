// Opens every story of a served docs Storybook (dev or built) in light and dark, and reports any that logs an error or
// a warning (a missing symbol, a failed import), renders nothing, or throws. Writes a screenshot of each to --shots.
//
//   bun scripts/check-stories.mjs --url http://127.0.0.1:6006 [--filter nc-kit-atoms] [--shots /tmp/shots]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : fallback; };
const url = arg('url', 'http://127.0.0.1:6006');
const filter = arg('filter', '');
const shots = arg('shots', '');
if (shots) mkdirSync(shots, { recursive: true });

const index = await (await fetch(url + '/index.json')).json();
const stories = Object.values(index.entries).filter((e) => e.type === 'story' && e.id.includes(filter));
const browser = await chromium.launch();
let failures = 0;
for (const story of stories) {
  for (const appearance of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1 });
    const problems = [];
    page.on('pageerror', (e) => problems.push('error: ' + e.message));
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/Lit is in dev mode|DevTools/.test(m.text())) problems.push(m.type() + ': ' + m.text().slice(0, 200)); });
    await page.goto(`${url}/iframe.html?id=${story.id}&viewMode=story&globals=appearance:${appearance}`);
    await page.waitForTimeout(700);
    // The frame's window when there is one (a window keeps the size it is given, so an empty one is 0 tall), else the root.
    const size = await page.evaluate(() => { const root = document.querySelector('#storybook-root nc-window, #storybook-root nc-app') ?? document.querySelector('#storybook-root'); const b = root?.getBoundingClientRect(); return b ? [Math.round(b.width), Math.round(b.height)] : [0, 0]; });
    if (size[0] < 10 || size[1] < 10) problems.push(`renders nothing (${size.join('×')})`);
    if (shots && appearance === 'light' || shots && problems.length) await page.screenshot({ path: `${shots}/${story.id}-${appearance}.png`, fullPage: true });
    if (problems.length) { failures++; console.log(`FAIL ${story.id} (${appearance})\n  ${[...new Set(problems)].join('\n  ')}`); }
    await page.close();
  }
}
console.log(`${stories.length} stories, ${failures} failing (light and dark)`);
await browser.close();
process.exit(failures ? 1 : 0);
