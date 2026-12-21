#!/usr/bin/env bun
// Runs an app's features (tests/features/*.feature) on its SwiftUI prototype, and records which pass.
//
//   bun ../../packages/tooling/prototype-features/run.mjs [--device "iPhone 16 Pro"] [--udid <simulator>] [--app <app folder>]
//
// Run from an app folder. It plays each scenario in the Simulator through FeatureRunner.swift, opening its screen as
// the UI spec does (requirements/prototype/spec/screens.json), and writes tests/features/prototype-results.json: each
// scenario, by a key its words decide, passed or failed and why. The web app's run (features.js) refuses a scenario
// the prototype hasn't passed as it is written, so the design leads and the build follows.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { clearStatusBar, prepareSimulator, runPrototypeTest } from '../prototype-spec/simulator.mjs';
import { featureScenarios, resultsFile } from './features.js';

const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const appDir = resolve(option('app', process.cwd()));
const prototypeDir = join(appDir, 'requirements/prototype');
const manifest = JSON.parse(readFileSync(join(prototypeDir, 'spec/screens.json'), 'utf8'));
const deviceName = option('device', manifest.device ?? 'iPhone 16 Pro');

const scenarios = featureScenarios(appDir);
const work = mkdtempSync(join(tmpdir(), 'prototype-features-'));
const plan = join(work, 'plan.json'), out = join(work, 'results.json');
writeFileSync(plan, JSON.stringify({
  bundle: manifest.bundle, settle: manifest.settle,
  scenarios: scenarios.map(({ key, name, screen, steps }) => ({ key, name, launch: screen.launch ?? [], open: screen.steps ?? [], steps })),
}));

const device = prepareSimulator({ deviceName, udid: option('udid', null), appearance: manifest.appearance ?? 'dark' });
console.log(`Running ${scenarios.length} scenarios on the prototype, ${deviceName}`);
runPrototypeTest({ prototypeDir, device, testClass: 'PrototypeFeatureRunner', env: { FEATURES_PLAN: plan, FEATURES_OUT: out } });
clearStatusBar(device);

let results;
try { results = JSON.parse(readFileSync(out, 'utf8')); } catch { console.error('The runner wrote no results (see above).'); process.exit(1); }
// Only the scenarios as they are written now: a changed or removed one's old result goes.
const recorded = Object.fromEntries(scenarios.map(({ key, file, name }) => [key, { feature: file, scenario: name, ...results[key] }]));
writeFileSync(resultsFile(appDir), JSON.stringify({
  $comment: 'Written by bun run features:prototype (packages/tooling/prototype-features). The web app runs a scenario only once the prototype has passed it as written.',
  device: deviceName, scenarios: recorded,
}, null, 1) + '\n');
const failed = Object.values(recorded).filter(result => !result.passed);
console.log(`${scenarios.length - failed.length} of ${scenarios.length} scenarios pass on the prototype.`);
for (const result of failed) console.log(`  FAIL ${result.feature}, "${result.scenario}": ${result.failure ?? 'not run'}`);
if (failed.length) process.exit(1);
