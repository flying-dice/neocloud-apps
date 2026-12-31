#!/usr/bin/env bun
// Builds, stages and deploys the apps to a NeoCloud server (NeoC2). There is no other way to deploy them.
//
//   bun run neoc2:stage -- --target dev --all          build all 20, and write build/neoc2/dev/<id>.tar.gz
//   bun run neoc2:stage -- --target dev notes desktop  only these folders of apps/
//   bun run neoc2:deploy -- --target dev --all         stage them again, upload them, and check that they are live
//   bun run neoc2:test                                 the tests, without a server
//   bun run neoc2:test:host                            the handlers in a neocloud of this computer (NEOC2_HOST_BIN)
//   bun run neoc2:test:image                           the same in the official NeoCloud image, which needs only Docker
//
// --target is dev or main, and has no default. Only a deploy needs settings, from the environment or .env:
//   NEOC2_DEV_ORIGIN, NEOC2_MAIN_ORIGIN  two separate servers, with https (http only on this computer). A dev deploy needs both.
//   NEOC2_DEV_TOKEN, NEOC2_MAIN_TOKEN    the token of the server that is deployed to. The two must differ.

import { checkNeeds, checkServer, connect, deploy, deployTarget } from './neoc2-deploy.mjs';
import { ROOT, TARGETS, selectApps, stage, versionOf } from './neoc2-stage.mjs';

const USAGE = 'Usage: bun run neoc2:stage|neoc2:deploy -- --target dev|main (--all | APP_FOLDER...)';

export function parseArguments([command, ...rest]) {
  const usage = problem => new Error(`${problem}\n${USAGE}`);
  if (!['stage', 'deploy'].includes(command)) throw usage('The command must be stage or deploy.');
  const folders = [];
  let all = false;
  let target;
  if (rest[0] === '--') rest.shift();
  while (rest.length) {
    const argument = rest.shift();
    if (argument === '--all') all = true;
    else if (argument === '--target' || argument.startsWith('--target=')) {
      if (target !== undefined) throw usage('Give --target once.');
      target = argument === '--target' ? rest.shift() ?? '' : argument.slice('--target='.length);
    } else if (argument.startsWith('-')) throw usage(`Unknown option: ${argument}.`);
    else folders.push(argument);
  }
  if (!TARGETS.includes(target)) throw usage('Say --target dev or --target main. There is no default.');
  return { command, target, all, folders };
}

export async function run(argv, { env = process.env, root = ROOT, build, fetcher, version, log = console.log } = {}) {
  const { command, target, all, folders } = parseArguments(argv);
  const selected = selectApps(folders, all, root);
  // A deploy that can't go ahead says so before the builds.
  const server = command === 'deploy' ? connect(deployTarget(target, env), fetcher) : undefined;
  if (server) {
    await checkServer(server);
    await checkNeeds(selected, server);
  }
  const staged = stage(selected, { target, version: version ?? versionOf(target, root), root, build });
  for (const app of staged) log(`Staged: ${app.path} (${app.files.size} files, ${Math.ceil(app.archive.length / 1024)} KiB)`);
  // All of them are staged by now, so a broken app stops a deploy before the first upload.
  if (server) await deploy(staged, server, log);
  return staged;
}

if (import.meta.main) {
  try {
    await run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
