// Runs neoc2.host.test.mjs in the official NeoCloud image: bun run neoc2:test:image. It needs Docker with BuildKit, and no
// NeoC2 checkout or Rust. Plain Node runs it too, so CI needs no Bun.
//
// The container has no network, no mount and no setting of this computer, and can write only to its own /tmp.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Runs docker, and ends this program with its exit code if it fails. */
function docker(args, stdout) {
  const done = spawnSync('docker', args, {
    cwd: ROOT, encoding: 'utf8', stdio: ['ignore', stdout, 'inherit'],
    // Only BuildKit reads the .dockerignore of a Dockerfile. Without it, the whole checkout would go to Docker.
    env: { ...process.env, DOCKER_BUILDKIT: '1' },
  });
  if (done.error) console.error(`docker does not run: ${done.error.message}`);
  if (done.status !== 0) process.exit(done.status || 1);
  return done.stdout;
}

// By its id, so it gets no tag.
const image = docker(['build', '--quiet', '--file', 'scripts/neoc2.host.Dockerfile', '.'], 'pipe').trim();
docker(['run', '--rm', '--pull=never', '--network=none', '--read-only', '--tmpfs=/tmp', image], 'inherit');
