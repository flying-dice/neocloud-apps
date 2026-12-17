# NeoCloud Containers

Containers shows the Docker containers in an operator-approved label scope and displays the details returned by the scoped provider. The window reads the scope again every five seconds, and **Refresh** retries when Docker is unavailable. The iPad layout keeps navigation, inventory and inspector in view. Narrow screens have a sidebar button and a back button from the inspector.

Use **Recipes** to create, edit and remove an image name and Dockerfile from the app’s own Postgres schema. Recipe names are unique across equivalent Docker tags. Removing a recipe keeps any images built from it. Recipes are available independently of Docker. Recipe writes require the `X-Workspace-Request: 1` header used by the browser workspace. The qualified Docker provider supports inventory and redacted inspection. Logs, lifecycle controls, Compose grouping, image builds, and image, volume and network inventory are unavailable.

[Requirements vault](requirements/index.md) · [Design and qualified scope](requirements/designs/003-neocloud-migration.md)

## Develop

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
python3 tests/check_route_access.py
python3 scripts/package_release.py v0.1.0-dev dist
```

The window is a Svelte 5 app (`src/`) on Framework7 Svelte with its iOS theme, pinned in `package.json` ([design note](requirements/designs/004-framework7-svelte.md)); `bun run build` writes the release files to `app/public/`, which is not committed. `bun run dev` serves it with Vite; set `CONTAINERS_API_ORIGIN` to an installed node to proxy `/api`.

The launcher opens Containers at `/apps/containers/`. The Docker flow requires a sealed Linux x64 archive, the [qualified Docker provider](https://github.com/flying-dice/neoc/tree/59d90b8590585032c5b8b83df2588ae8779c21ae/spec/neocloud/a7-containers-provider), and an operator grant for the bundled native module `hyper`. The source package can be used for recipes without native support.

Run the sealed build on Linux with the published NeoC `v0.4.0-alpha.2` CLI and the [Hyper v0.1.0 Linux x64 release archive](https://github.com/flying-dice/neoc-vnd-hyper/releases/tag/v0.1.0). The build validates the pinned Hyper digest and ABI before extracting the library.

```sh
python3 scripts/package_sealed.py v0.1.0-dev dist \
  --neoc /path/to/neoc \
  --hyper /path/to/neoc-hyper-0.1.0-x86_64-unknown-linux-gnu.tar.gz
```

The node operator retains the SQL and launcher grants, allows the sealed app's `hyper` module, and configures `CONTAINERS_PROVIDER_URL` with the fixed loopback provider origin, `CONTAINERS_PROVIDER_TOKEN` with its credential, and `CONTAINERS_ACCESS_SHA256` with the SHA-256 digest of the separate 64-character hexadecimal bearer given to authorized API clients. The Docker provider enforces the label scope and verifies membership on inspection.

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
