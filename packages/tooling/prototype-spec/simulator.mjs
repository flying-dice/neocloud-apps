// The Simulator and the prototype, ready for a UI test: shared by extract.mjs (the UI spec) and
// ../prototype-features/run.mjs (the features).
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const run = (command, argv, options = {}) => execFileSync(command, argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...options });

/** The named simulator (or the one with --udid), booted, in the appearance, with a fixed status bar. */
export function prepareSimulator({ deviceName, udid, appearance }) {
  const devices = Object.values(JSON.parse(run('xcrun', ['simctl', 'list', 'devices', 'available', '-j'])).devices).flat();
  // --udid picks one simulator of that model when several share the name (one someone else is using stays untouched).
  const device = udid ? devices.find(d => d.udid === udid)
    : devices.find(d => d.name === deviceName && d.state === 'Booted') ?? devices.find(d => d.name === deviceName);
  if (!device) throw new Error(udid ? `No simulator with UDID ${udid}.` : `No simulator named ${deviceName}.`);
  if (device.state !== 'Booted') { run('xcrun', ['simctl', 'boot', device.udid]); run('xcrun', ['simctl', 'bootstatus', device.udid, '-b']); }
  run('xcrun', ['simctl', 'ui', device.udid, 'appearance', appearance]);
  spawnSync('xcrun', ['simctl', 'status_bar', device.udid, 'override', '--time', '9:41', '--batteryState', 'charged', '--batteryLevel', '100',
    '--wifiBars', '3', '--cellularMode', 'notSupported']);
  return device;
}

export const clearStatusBar = device => spawnSync('xcrun', ['simctl', 'status_bar', device.udid, 'clear']);

/** The prototype's Xcode project name (project.yml). */
export const projectName = prototypeDir => readFileSync(join(prototypeDir, 'project.yml'), 'utf8').match(/^name:\s*(\S+)/m)[1];

/**
 * Builds the prototype and its UI-test target, then runs one test class of it with the environment given (each key
 * reaches the test without its TEST_RUNNER_ prefix). Returns the test's exit status; throws when the prototype
 * doesn't build.
 */
export function runPrototypeTest({ prototypeDir, device, testClass, env }) {
  const project = projectName(prototypeDir);
  run('xcodegen', [], { cwd: prototypeDir });
  // Build the app and the tests first: `test` alone may reuse a stale app.
  const xcode = ['-scheme', project, '-destination', `id=${device.udid}`, '-derivedDataPath', 'build', '-quiet'];
  const built = spawnSync('xcodebuild', ['build-for-testing', ...xcode], { cwd: prototypeDir, stdio: 'inherit' });
  if (built.status !== 0) throw new Error('The prototype did not build.');
  const test = spawnSync('xcodebuild', ['test-without-building', ...xcode, `-only-testing:${project}Spec/${testClass}`], {
    cwd: prototypeDir, stdio: 'inherit',
    env: { ...process.env, ...Object.fromEntries(Object.entries(env).map(([key, value]) => ['TEST_RUNNER_' + key, value])) },
  });
  return test.status;
}
