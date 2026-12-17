# Todos for NeoCloud

Todos keeps tasks in smart lists and lists of your own. The app runs in NeoCloud with its own Postgres schema and shares three scoped operations with the Agents app.

The window is built with Framework7 Svelte in its iOS theme. On a large iPad, Lists, the current list and the selected todo sit side by side. Smaller windows keep the same board and selections as panes move into the navigation stack. [Requirements vault](requirements/index.md) · [SwiftUI design](requirements/designs/003-todos-os27.md) · [Web implementation](requirements/designs/006-framework7-svelte.md)

In the NeoCloud catalog select GitHub, use `flying-dice/neocloud-todos` and select assets matching `todos-*.tar.gz`. Accept the capabilities declared in the manifest. GitHub Actions builds and publishes the archive for a version tag. The `v0.0.0-template.1` prerelease is the original template verification.

Svelte 5, `framework7` and `framework7-svelte` 9.4.0 are bundled locally with the icon font and licence notices. Build them into `app/public` with `bun install --ignore-scripts` followed by `bun run build` before testing or packaging; the release carries the built assets. The [browser checks](tests/browser/README.md) cover navigation and editing in Chromium and WebKit.

```sh
bun install --ignore-scripts && bun run build
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
python3 scripts/package_release.py v0.0.0-dev dist
python3 scripts/check_todos.py http://127.0.0.1:8080
```

Capture the original SwiftUI baseline with `scripts/capture.sh <iphone-udid> <ipad-11-udid> <ipad-13-udid>` on Xcode with booted OS 27 simulators.

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
