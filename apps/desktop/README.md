# Apps, the NeoCloud desktop

A Svelte desktop on Framework7 with its iOS theme: every app that registers itself, on a Home Screen, opened in windows
(each an iframe of the app). Kept simple: a window floats, goes full screen, or takes half the screen.

In Safari, open the launcher and choose **Share → Add to Home Screen** to save Apps with its grid icon. VOS serves the icon from the launcher itself. The text-only alpha.2 catalog archive loads the same artwork from the matching GitHub commit.

- **Home Screen** shows the registered apps as icons. Tap the Search field below the icons or press Cmd/Ctrl+K from the desktop.
  Type an app name or description and press Enter to open the first match. Clear or Escape restores the full grid.
- **Windows:** no title, just a bar to move the window by and a ••• menu, in a Framework7 popover: the layouts as a
  segmented row of icons (Window, Full Screen, Split View Left, Split View Right; the current one selected), then Reload
  and Close.
  Resize a floating window by the arc in its corner; double-click its bar for full screen.
- **Snap by dragging:** drag a window by its bar to the top edge for full screen, to the left or right edge for that
  half, or into a corner (top left, bottom left, top right, bottom right) for that quarter. A preview shows where it
  will go before you let go; drag it away again and it floats where it was.
- **Home bar:** goes back to the Home Screen. The windows stay loaded; an open app's icon brings them all back, that
  one in front. The layout is kept in the browser across reloads.
- **Phones:** one app at a time, edge to edge, upright or on their side (narrower than 700 px, or a touch screen shorter
  than 500 px). There is no Home bar: the ••• menu offers Home Screen, Reload and Close. Tablets and desktops keep windows.

## Desktop registration

Install this repository as the app `apps`. It shares the KV namespace at `kv://apps/registry`. To appear on the
desktop, include `"resource_allowlist": ["kv://apps/registry"]` in your manifest and write an entry under your app name.

```luau
require("kv://apps/registry"):put("notes", {
  title = "Notes",
  url = "/apps/notes/",
  icon = "square_pencil",
  color = "#f5b400",
  description = "Notes in folders",
})
```

The launcher accepts the fleet’s existing icon names, which are [Framework7 Icons](https://framework7.io/icons/) names
(`src/icons.js`), and shows a generic app symbol for unfamiliar names. Catch an unavailable registry when your app also runs without the desktop. Deleting a registry entry removes its icon.

## Install

In NeoCloud, use **Projects → Add from releases**. Choose GitHub, keep the default host, use app name `apps`, enter
`flying-dice/neocloud-apps`, and set the asset pattern to `apps-*.tar.gz`. The repository is public. Use a
NeoCloud build with support for [resource URIs](https://github.com/flying-dice/neoc/commit/c652650ae0ad04b4f53b92e7b239993484e1ecb4)
and accept the declared modules when installing the first release.

On Linux x64, use the sealed `apps-<version>-linux_x64.app.ntar` release asset for direct NeoCloud deployment.
It contains the original Home Screen PNGs and serves them from the launcher mount, alongside the manifest and UI bundle.
The text-only catalog asset uses commit-pinned artwork URLs. [Deploying a sealed app](https://github.com/flying-dice/neoc/blob/afe4969dc75ecfc71e8b46db492b4e381dd45bf3/crates/neocloud/requirements/stories/040-deploy-a-sealed-app.md).

## Building the UI

The launcher is a Svelte 5 and Vite 8 app on Framework7 Svelte with the iOS theme, the portfolio's shared example
([decision](design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7),
[design note](design/2026-12-13-svelte-launcher.md)). `package.json` pins `framework7`, `framework7-svelte`, `svelte`,
`vite` and `@sveltejs/vite-plugin-svelte` exactly, in the workspace root's `package.json` catalog. These pins are the fleet's reference:
`scripts/check-fleet-reuse.mjs`, run from a directory holding the NeoCloud app checkouts, checks every migrated app (and
the template, once it has a UI) against them and lists the apps still on the Fleet UI Kit. CI runs it with `--self` on
the launcher alone.

Run `bun install --ignore-scripts` and `bun run build` from the repository root, as CI does. The build writes the page, one
module, one stylesheet (the Framework7 Icons font inlined) and `notices.txt` to `build/public/`. The build copies only
the Home Screen artwork and manifest from `app/public/` beside them. `build/` is ignored by Git, and
`bun run dev` serves the launcher locally;
set `APPS_API_ORIGIN` to a NeoCloud host to use its registry.

- `src/main.js` installs Framework7's lite core with the Popover and Searchbar modules and the Svelte plugin.
- `src/App.svelte` is the Framework7 `App`: the Home Screen, the stage of windows, the Home bar and the window menus.
- `src/HomeScreen.svelte` draws the icons and Search (a Framework7 Searchbar); `src/AppWindow.svelte` a window, its
  drag, resize and snapping; `src/WindowMenu.svelte` the ••• menu, a Framework7 Popover with a Segmented row and a List.
- `src/icons.js` maps registry icon names to Framework7 Icons glyphs.
- `src/desktop.svelte.js` holds the windows' state and persistence, `src/registry.svelte.js` the registry,
  `src/layout.js` the window geometry and `src/surface.js` the phone status bar colour.
- `src/viewport.svelte.js` holds the `PHONE` media query. The first-paint script in `index.html` and the component
  stylesheets repeat it.

### The retired kit bundle

`app/public/uikit.js` and `uikit-notices.txt` are the generated Fleet UI Kit bundle and its licence notices from before
the Svelte port. The launcher no longer uses the kit, and these files stay at their Git paths for now
([design note](design/2026-12-13-svelte-launcher.md#the-retired-kit-bundle)). Nothing builds, ships or serves them:

- Packaging ships `build/public/` as the app's `public/`, never `app/public/`. `scripts/package_release.py` stops on any
  file the build did not write.
- `scripts/test_home_screen.py` checks that no packaged file matches the retired files by name or content, and that the
  build copies only the artwork. It also checks that the build leaves `app/public/` exactly as committed.
- `vite.config.js` denies the retired files to the dev server, and `tests/unit/dev-server.test.js` checks this.

## Releasing

Push a version tag to GitHub. GitHub Actions builds and verifies the text-only source archive and the Linux x64
sealed archive. The release publishes the same files verified by CI. A tag such as `v1.2.0-rc.1` publishes a prerelease.

```sh
git tag v1.2.0
git push origin v1.2.0
```

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. On fresh Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
