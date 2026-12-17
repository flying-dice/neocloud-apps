import { fileURLToPath } from 'node:url';
import { build } from 'vite';

export const root = fileURLToPath(new URL('../../', import.meta.url));

let output;

/**
 * The production build's files, built in memory so app/public/ stays as the build left it. `node --test` runs each
 * test file in its own process, so this builds once per file.
 */
export function inMemoryBuild() {
  output ??= build({ root, configFile: root + 'vite.config.js', logLevel: 'silent', build: { write: false, emptyOutDir: false } })
    .then(results => [results].flat().flatMap(result => result.output));
  return output;
}
