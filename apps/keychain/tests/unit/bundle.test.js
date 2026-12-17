// The bundle keeps the page's content security policy: everything it loads is local, with no eval.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inMemoryBuild } from './build.js';

test('the bundle stays on the page: no remote loads, eval or Fleet UI Kit', async () => {
  const output = await inMemoryBuild();
  const html = output.find(file => file.fileName === 'index.html').source;
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-/);
  for (const file of output.filter(file => /\.(js|css)$/.test(file.fileName))) {
    const source = String(file.code ?? file.source);
    assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org\/)[^\s"'`)]*\.(?:js|css|woff2?)\b/, file.fileName);
    assert.doesNotMatch(source, /\beval\(|new Function\(/, file.fileName);
    assert.doesNotMatch(source, /uikit-lit|<ui-[a-z]/, file.fileName);
  }
});
