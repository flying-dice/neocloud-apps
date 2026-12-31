// The legacy deploy's rules, checked offline: bun test ./scripts/legacy.test.mjs
import { YAML } from 'bun';
import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NEOC2_APPS, legacyManifest, legacyModule, legacySource, legacyStage, previewApps } from './legacy.mjs';

const root = join(import.meta.dir, '..');
const apps = readdirSync(join(root, 'apps')).filter(dir => existsSync(join(root, 'apps', dir, 'app/neocloud.json'))).sort();

describe('the legacy spelling', () => {
  test('covers the modules that the NeoC2 apps use', () => {
    expect(['http', 'sql', 'kv', 'env', 'json', 'unicode'].map(name => legacyModule(`@neocloud/${name}`)))
      .toEqual(['neocloud:http', 'neocloud:sql', 'neocloud:kv', 'neocloud:env', '@neoc/json', '@neoc/unicode']);
  });

  test('leaves every other name alone', () => {
    for (const name of ['kv://apps/registry', './text', 'neocloud:http', '@neoc/json', '@bollard']) expect(legacyModule(name)).toBe(name);
  });

  test('refuses a module it does not know', () => {
    for (const name of ['@neocloud/log', '@neocloud/uuid', '@neocloud/toString']) expect(() => legacyModule(name)).toThrow('no legacy spelling');
  });

  test('changes literal requires only', () => {
    expect(legacySource([
      'local http = require("@neocloud/http")',
      "local json = require '@neocloud/json'",
      'local text = require("./text")',
      'require("kv://apps/registry"):put("notes", {})',
      '-- built on @neocloud/shell',
      'local words = "@neocloud/http"',
    ].join('\n'))).toBe([
      'local http = require("neocloud:http")',
      "local json = require '@neoc/json'",
      'local text = require("./text")',
      'require("kv://apps/registry"):put("notes", {})',
      '-- built on @neocloud/shell',
      'local words = "@neocloud/http"',
    ].join('\n'));
  });

  test('changes nothing in the manifest but its apis', () => {
    const manifest = {
      app: 'apps',
      apis: ['@neocloud/http', '@neocloud/json'],
      resources: { kv: { registry: { share: '*' } } },
      resource_allowlist: ['kv://apps/registry'],
    };
    const before = structuredClone(manifest);
    expect(legacyManifest(manifest)).toEqual({ ...before, apis: ['neocloud:http', '@neoc/json'] });
    expect(manifest).toEqual(before);
  });
});

describe('a stage', () => {
  const stage = mkdtempSync(join(tmpdir(), 'legacy-test-'));
  afterAll(() => rmSync(stage, { recursive: true, force: true }));

  test('has its sources translated, and its public files untouched', () => {
    const source = 'local unicode = require("@neocloud/unicode")\n';
    mkdirSync(join(stage, 'lib'));
    mkdirSync(join(stage, 'public'));
    for (const file of ['main.luau', 'lib/text.luau', 'public/sample.luau']) writeFileSync(join(stage, file), source);
    legacyStage(stage);
    expect(readFileSync(join(stage, 'main.luau'), 'utf8')).toBe('local unicode = require("@neoc/unicode")\n');
    expect(readFileSync(join(stage, 'lib/text.luau'), 'utf8')).toBe('local unicode = require("@neoc/unicode")\n');
    expect(readFileSync(join(stage, 'public/sample.luau'), 'utf8')).toBe(source);
  });
});

test.each(NEOC2_APPS)('%s requires only what its legacy manifest lists', dir => {
  const folder = join(root, 'apps', dir, 'app');
  const manifest = legacyManifest(JSON.parse(readFileSync(join(folder, 'neocloud.json'), 'utf8')));
  expect(manifest.apis.filter(name => name.startsWith('@neocloud/'))).toEqual([]);
  for (const path of readdirSync(folder, { recursive: true })) {
    if (!path.endsWith('.luau') || /^public[\\/]/.test(path)) continue;
    const source = legacySource(readFileSync(join(folder, path), 'utf8'));
    for (const [, name] of source.matchAll(/\brequire\s*\(?\s*["'`]((?:@|neocloud:)[^"'`]+)["'`]/g)) expect(manifest.apis).toContain(name);
  }
});

describe('an automatic preview', () => {
  const legacyApps = apps.filter(dir => !NEOC2_APPS.includes(dir));

  test('knows the nine apps on NeoC2, and keeps Assistants with Chats, which its UI needs', () => {
    expect([...NEOC2_APPS].sort()).toEqual([
      'desktop', 'notebooks', 'notes', 'notes-react', 'notes-svelte', 'notes-vanilla', 'notes-vue', 'projects', 'pwadebug',
    ]);
    expect(previewApps(apps, ['apps/assistants/app/main.luau'])).toEqual(['assistants']);
  });

  test('ignores CI, the root package.json, the scripts and the NeoC2 apps', () => {
    expect(previewApps(apps, [
      '.gitlab-ci.yml', 'package.json', 'scripts/deploy.mjs', 'scripts/legacy.mjs', 'AGENTS.md', 'README.md',
      ...NEOC2_APPS.flatMap(dir => [`apps/${dir}/app/neocloud.json`, `apps/${dir}/package.json`]),
    ])).toEqual([]);
  });

  test.each(['packages/shell/src/index.js', 'bun.lock'])('takes every app that is not on NeoC2 after a change to %s', path => {
    expect(previewApps(apps, [path])).toEqual(legacyApps);
    expect(previewApps(apps, [path, 'apps/notes/app/main.luau'])).toEqual(legacyApps);
  });

  test('still takes another app whose own folder changed', () => {
    expect(previewApps(apps, ['.gitlab-ci.yml', 'apps/chats/app/main.luau', 'apps/notes/app/main.luau'])).toEqual(['chats']);
  });

  test('starts in CI for exactly the same changes', () => {
    const ci = YAML.parse(readFileSync(join(root, '.gitlab-ci.yml'), 'utf8'));
    const paths = [...legacyApps.map(dir => `apps/${dir}/**/*`), 'packages/**/*', 'bun.lock'].sort();
    const uploads = ci['deploy-dev'].rules.filter(rule => rule.when !== 'never');
    expect(uploads).toHaveLength(2);
    for (const rule of uploads) expect([...rule.changes].sort()).toEqual(paths);
    for (const job of ['deploy-dev-manual', 'deploy-main']) for (const rule of ci[job].rules) expect(rule.when).toBe('manual');
  });
});
