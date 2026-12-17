# Calculator

A house-style NeoCloud app: the approved OS 27 keypad on Framework7 Svelte's iOS theme over one stateless `calculate`
operation that agents can call too, so the keypad and an agent always give the same answer.

- `app/main.luau`: `POST api/calculate` with `{ "expression": "2 + 3 × 4" }` → `{ expression, result, display }`;
  errors `{ error, code, data? }` (1 divide by zero, 2 invalid expression, 3 too large). `GET api` describes it.
- `src/`: the Svelte 5 keypad on [Framework7 Svelte](https://framework7.io/svelte/), keyboard input, and the
  [approved OS 27 layout](requirements/designs/004-framework7-implementation.md). `bun run build` writes the served page
  to `app/public/`.
- Registers with the [NeoCloud desktop](https://github.com/flying-dice/neocloud-apps) at `kv://apps/registry` when the desktop is available.

## Install

In NeoCloud, use **Projects → Add from releases**. Choose GitHub, keep the default host, use app name `calculator`, enter
`flying-dice/neocloud-calculator`, and set the asset pattern to `calculator-*.tar.gz`. The repository is public. Use a
NeoCloud build with support for [resource URIs](https://github.com/flying-dice/neoc/commit/c652650ae0ad04b4f53b92e7b239993484e1ecb4)
and accept the declared modules when installing the first release.

## Building the web assets

Use Node.js 22 and install the pinned dependencies. The build bundles the Svelte app with Framework7's lite core, its
Toast module, its CSS and the Framework7 Icons font into `app/public/` (not committed), with `notices.txt` naming every
package copy the bundle carries and its licence. Nothing loads from another origin.

The stack follows the [portfolio decision](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)
and the Apps launcher: `framework7` and `framework7-svelte` 9.4.0, `framework7-icons` 5.0.5, `svelte` 5.59.2, `vite`
8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly in the workspace root's `package.json` catalog. `src/main.js` installs the lite core
with the Toast module and `Framework7.use(Framework7Svelte)`, then mounts `src/App.svelte`, a Framework7 `App` with
`theme="ios"`. The keys are Framework7 `Button`s themed through Framework7's button variables. Calculator's own CSS
(`src/style.css`) sets Framework7 variables and Calculator's own classes, and declares the Framework7 Icons font face and
its `.f7-icons` class from the woff2 alone.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
```

`bun run dev` serves the app with Vite; set `CALCULATOR_API_ORIGIN` to a NeoCloud node to proxy `api/calculate`.

## Releasing

Push a version tag to GitHub. GitHub Actions validates the app archive and publishes
`calculator-<version>.tar.gz` as a release asset. A tag such as `v1.2.0-rc.1` publishes a prerelease.

```sh
git tag v1.2.0
git push origin v1.2.0
```

## Component development

Use Node 22 and run `bun install --ignore-scripts --no-audit --no-fund` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
