# NeoCloud Projects

Projects keeps an issue board, an issue list and a tree of pages in each project.
The app stores records in its own NeoCloud PostgreSQL schema. The window is a
Svelte app on Framework7 Svelte with its iOS theme, built with Vite into
`app/public` and served from the app's own origin. See
[Projects on Framework7 Svelte](requirements/designs/003-framework7-svelte.md).

## Run locally

```sh
neocloud dev app
```

Open `/apps/projects/` on the dev node. The app also accepts the slashless mount.
For the window alone, `PROJECTS_API_ORIGIN=http://<node> bun run dev` proxies the API.

## Build and verify

`app/public` is build output and is not tracked. `bun run build` bundles the
window with Framework7, its icon font and `notices.txt`, which lists each
bundled package with its licence.

```sh
bun install --ignore-scripts
bun run build
python3 -m unittest discover -s tests
python3 scripts/package_release.py v0.0.0-local dist
python3 -B tests/browser/check_projects.py --public-dir app/public
```

Run the API tests against a disposable deployment. They create and delete records.

```sh
PROJECTS_TEST_API=http://127.0.0.1:8080/apps/projects/api/ python3 -m unittest discover -s tests
```

The manifest grants HTTP, SQL and Unicode text measurement, plus access to the
Apps registry binding when present.

- [Requirements vault](requirements/index.md)
- [Approved OS 27 design](requirements/approval/index.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
