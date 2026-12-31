// What the legacy deploy (scripts/deploy.mjs) needs to know about the apps that moved to NeoC2's NeoCloud host. Nothing
// here runs on import, so the tests (scripts/legacy.test.mjs) can use it without a node, a token or Git.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APPS } from './neoc2-stage.mjs';

/** The app folders that belong to the NeoC2 host. The legacy host gets one only when a person names it (or uses --all). */
export const NEOC2_APPS = [...APPS.keys()];

// The canonical module names in those apps, as the legacy host spells them.
const LEGACY_MODULES = {
  '@neocloud/http': 'neocloud:http',
  '@neocloud/sql': 'neocloud:sql',
  '@neocloud/kv': 'neocloud:kv',
  '@neocloud/env': 'neocloud:env',
  '@neocloud/json': '@neoc/json',
  '@neocloud/unicode': '@neoc/unicode',
};

/** One module name for the legacy host. Every other name, such as kv://apps/registry or ./text, stays as it is. */
export function legacyModule(name) {
  if (!name.startsWith('@neocloud/')) return name;
  if (!Object.hasOwn(LEGACY_MODULES, name)) throw new Error(`${name} has no legacy spelling in scripts/legacy.mjs.`);
  return LEGACY_MODULES[name];
}

/** A Luau source with the names it requires in the legacy spelling. Only literal requires change. */
export const legacySource = source =>
  source.replace(/(\brequire\s*\(?\s*)(["'`])(@neocloud\/[^"'`]*)\2/g, (_, call, quote, name) => call + quote + legacyModule(name) + quote);

/** The manifest with its apis in the legacy spelling. Its resources and resource_allowlist stay as they are. */
export const legacyManifest = manifest => (manifest.apis ? { ...manifest, apis: manifest.apis.map(legacyModule) } : manifest);

/** Rewrites the Luau sources of a temporary stage in place. public/ holds the built page, never a source. */
export function legacyStage(stage) {
  for (const path of readdirSync(stage, { recursive: true })) {
    if (!/\.luau?$/.test(path) || /^public[\\/]/.test(path)) continue;
    const file = join(stage, path);
    const source = readFileSync(file, 'utf8');
    const translated = legacySource(source);
    if (translated !== source) writeFileSync(file, translated);
  }
}

// A change to one of these can change every app. CI, the root package.json and these scripts are left out on purpose: a change
// to how the repo is built or deployed must not upload every app.
const SHARED = /^(packages\/|bun\.lock$)/;

/** The apps that a deploy may pick by itself, never one on NeoC2: those whose own folder changed, or all after a shared change. */
export function previewApps(apps, changed) {
  const legacy = apps.filter(dir => !NEOC2_APPS.includes(dir));
  if (changed.some(path => SHARED.test(path))) return legacy;
  return legacy.filter(dir => changed.some(path => path.startsWith(`apps/${dir}/`)));
}
