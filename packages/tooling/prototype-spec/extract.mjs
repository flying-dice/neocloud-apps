#!/usr/bin/env bun
// Tokenises an app's SwiftUI prototype into the spec its web UI is checked against (check.js).
//
//   bun ../../packages/tooling/prototype-spec/extract.mjs [--device "iPhone 16 Pro"] [--udid <simulator>] [--only list,chat] [--appearance dark]
//
// Run from an app folder. It reads requirements/prototype/spec/screens.json, builds the prototype and its spec target
// (SpecCapture.swift), opens every screen in the Simulator and records its accessibility elements, then writes one
// spec per screen to requirements/prototype/spec/<device>/<screen>.json beside its screenshot. A spec is a list of
// tokens: each control or text the screen shows, as { role, name, frame: [x, y, width, height] } in points, with its
// value, placeholder, state and the row, bar or dialog it sits in.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const appDir = resolve(option('app', process.cwd()));
const prototypeDir = join(appDir, 'requirements/prototype');
const specDir = join(prototypeDir, 'spec');
const manifest = JSON.parse(readFileSync(join(specDir, 'screens.json'), 'utf8'));
const deviceName = option('device', manifest.device ?? 'iPhone 16 Pro');
const appearance = option('appearance', manifest.appearance ?? 'dark');
const only = option('only');
const project = readFileSync(join(prototypeDir, 'project.yml'), 'utf8').match(/^name:\s*(\S+)/m)[1];

/** The safe area the web page is given to stand in for the device's (points). */
const SAFE_AREAS = {
  'iPhone 16 Pro': { top: 62, bottom: 34 }, 'iPhone 17 Pro': { top: 62, bottom: 34 }, 'iPhone 16': { top: 59, bottom: 34 },
  'iPad Pro 13-inch (M4)': { top: 24, bottom: 20 }, 'iPad Pro 11-inch (M4)': { top: 24, bottom: 20 },
  // a home-button iPad: the 20 pt status bar, no home indicator
  'iPad (7th generation)': { top: 20, bottom: 0 },
};

const run = (command, argv, options = {}) => execFileSync(command, argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...options });

// The Simulator: the named device, booted, in the spec's appearance, with a fixed status bar.
const devices = Object.values(JSON.parse(run('xcrun', ['simctl', 'list', 'devices', 'available', '-j'])).devices).flat();
// --udid picks one simulator of that model when several share the name (one someone else is using stays untouched);
// the spec is still filed under the model's name.
const udid = option('udid', null);
const device = udid ? devices.find(d => d.udid === udid)
  : devices.find(d => d.name === deviceName && d.state === 'Booted') ?? devices.find(d => d.name === deviceName);
if (!device) throw new Error(udid ? `No simulator with UDID ${udid}.` : `No simulator named ${deviceName}.`);
if (device.state !== 'Booted') { run('xcrun', ['simctl', 'boot', device.udid]); run('xcrun', ['simctl', 'bootstatus', device.udid, '-b']); }
run('xcrun', ['simctl', 'ui', device.udid, 'appearance', appearance]);
spawnSync('xcrun', ['simctl', 'status_bar', device.udid, 'override', '--time', '9:41', '--batteryState', 'charged', '--batteryLevel', '100',
  '--wifiBars', '3', '--cellularMode', 'notSupported']);

// Build and run the capture. The runner writes straight to the host folder (Simulator processes share its file system).
const raw = mkdtempSync(join(tmpdir(), 'prototype-spec-'));
run('xcodegen', [], { cwd: prototypeDir });
console.log(`Capturing ${project} on ${deviceName} (${appearance}) into ${raw}`);
// Build the app and the capture first: `test` alone may reuse a stale app.
const xcode = ['-scheme', project, '-destination', `id=${device.udid}`, '-derivedDataPath', 'build', '-quiet'];
const built = spawnSync('xcodebuild', ['build-for-testing', ...xcode], { cwd: prototypeDir, stdio: 'inherit' });
if (built.status !== 0) { console.error('The prototype did not build.'); process.exit(1); }
const test = spawnSync('xcodebuild', ['test-without-building', ...xcode, '-only-testing:' + project + 'Spec/PrototypeSpecCapture'], {
  cwd: prototypeDir, stdio: 'inherit',
  env: { ...process.env, TEST_RUNNER_SPEC_SCREENS: join(specDir, 'screens.json'), TEST_RUNNER_SPEC_OUT: raw, ...(only ? { TEST_RUNNER_SPEC_ONLY: only } : {}) },
});
spawnSync('xcrun', ['simctl', 'status_bar', device.udid, 'clear']);

// Tokenise each screen.
const ROLES = {
  button: 'button', menuButton: 'button', popUpButton: 'button', staticText: 'text', textField: 'textbox', secureTextField: 'textbox',
  textView: 'textbox', searchField: 'searchbox', switch: 'switch', toggle: 'switch', link: 'link', image: 'img', icon: 'img',
  cell: 'row', navigationBar: 'navigation', toolbar: 'toolbar', tabBar: 'tablist', menuItem: 'menuitem', alert: 'alertdialog',
  segmentedControl: 'tablist', slider: 'slider', activityIndicator: 'progressbar', progressIndicator: 'progressbar',
};
const CONTAINERS = new Set(['row', 'navigation', 'toolbar', 'alertdialog', 'tablist']);
const SKIP = new Set(['keyboard', 'statusBar']);

/** The keyboard's frame when it is up, else null. */
function keyboardFrame(node) {
  if (node.type === 'keyboard') return node.frame;
  for (const child of node.children ?? []) { const found = keyboardFrame(child); if (found) return found; }
  return null;
}

function tokenise(record) {
  const { width, height } = record.window;
  const keyboard = keyboardFrame(record.tree);
  const tokens = [];
  const visit = (node, scope, buttonLabels) => {
    if (SKIP.has(node.type)) return;
    const role = ROLES[node.type];
    const [x, y, w, h] = node.frame;
    const onScreen = w > 0 && h > 0 && x < width && y < height && x + w > 0 && y + h > 0 && !(keyboard && y >= keyboard[1]);
    let token;
    // A text that repeats the button it is in is the button's title: the button's token covers it.
    // A nameless control over a named one (SwiftUI's Menu draws its button twice) adds nothing.
    const shadow = !node.label && tokens.some(t => t.name && t.frame.every((v, i) => Math.abs(v - node.frame[i]) < 0.5));
    // A monogram (initials in a disc) is a picture; XCUITest's snapshot lists its text even when VoiceOver doesn't.
    const monogram = role === 'text' && /^[A-Z?]{1,3}$/.test(node.label ?? '') && Math.abs(w - h) < 1 && w >= 16;
    if (role && onScreen && !shadow && !monogram && !(role === 'text' && buttonLabels.includes(node.label))) {
      token = { id: tokens.length, role, name: node.label ?? '', frame: node.frame };
      if (node.value != null && node.value !== node.label) token.value = node.value;
      if (node.placeholder) token.placeholder = node.placeholder;
      if (node.identifier) token.identifier = node.identifier;
      if (!node.enabled) token.disabled = true;
      if (node.selected) token.selected = true;
      if (node.focused) token.focused = true;
      if (scope != null) token.within = scope;
      // Pictures carry symbol names, not names a person reads: they are checked only where the web names them too.
      if (role === 'img') token.optional = true;
      tokens.push(token);
    }
    const nextScope = token && CONTAINERS.has(role) ? token.id : scope;
    const nextLabels = role === 'button' && node.label ? [...buttonLabels, node.label] : buttonLabels;
    for (const child of node.children ?? []) visit(child, nextScope, nextLabels);
  };
  visit(record.tree, null, []);
  return tokens;
}

const slug = deviceName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const out = join(specDir, slug);
mkdirSync(out, { recursive: true });
const written = [];
const hiddenKeyboards = [];
for (const file of readdirSync(raw).filter(name => name.endsWith('.json'))) {
  const record = JSON.parse(readFileSync(join(raw, file), 'utf8'));
  // A keyboard below the screen is the software keyboard hidden because the Simulator takes the Mac's (I/O > Keyboard >
  // Connect Hardware Keyboard): the screen was captured without it, which the web can't be checked against.
  const keyboard = keyboardFrame(record.tree);
  if (keyboard && keyboard[1] >= record.window.height) hiddenKeyboards.push(record.id);
  const spec = {
    screen: record.id, app: project, device: { name: deviceName, width: record.window.width, height: record.window.height,
      scale: record.scale, safeArea: manifest.safeArea ?? SAFE_AREAS[deviceName] ?? { top: 0, bottom: 0 } },
    appearance, launchedAt: record.launchedAt, screenshot: record.id + '.png', problems: record.problems, keyboard: keyboardFrame(record.tree), tokens: tokenise(record),
  };
  writeFileSync(join(out, file), JSON.stringify(spec, null, 1) + '\n');
  if (existsSync(join(raw, record.id + '.png'))) copyFileSync(join(raw, record.id + '.png'), join(out, record.id + '.png'));
  written.push(`${record.id}: ${spec.tokens.length} tokens${record.problems.length ? ' — ' + record.problems.join('; ') : ''}`);
}
if (hiddenKeyboards.length) {
  console.error(`The software keyboard was hidden in ${hiddenKeyboards.join(', ')}: in the Simulator, turn off I/O > Keyboard > ` +
    'Connect Hardware Keyboard (or Toggle Software Keyboard), then extract those screens again (--only).');
  process.exitCode = 1;
}
console.log(written.length ? `Wrote ${out}\n  ` + written.join('\n  ') : 'No screens were captured.');
if (test.status !== 0) { console.error('The capture reported problems (see above).'); process.exit(1); }
