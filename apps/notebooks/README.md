# NeoCloud Notebooks

Notebooks keeps Markdown notes in separate libraries. Readers can follow links, browse tags and backlinks, and tick tasks. The writer autosaves and retains a draft if saving fails or an outside change conflicts.

## Run locally

```sh
bun install --ignore-scripts
bun run build
neocloud dev app
```

The browser app is in [src/](src/). It is a Svelte 5 app on Framework7 Svelte with the iOS theme, built with Vite. Vite bundles Framework7, Framework7 Icons, Svelte and Markdown-it, with HTML disabled in Markdown-it. The stack's versions are pinned exactly to the Apps launcher's. Builds generate `app/public` for NeoCloud, including the icon font and a `notices.txt` of the bundled packages' licences, so the app runs without a CDN.

Framework7 supplies the pages, bars, lists, search fields, segmented control, buttons, checkboxes, menus, alerts, popup and toast. [The app stylesheet](src/style.css) sets Framework7's theme variables and lays out the panes. It also styles the Markdown reader, editor and graph. It does not restyle Framework7's components. The [Framework7 design note](requirements/designs/003-framework7-svelte.md) maps each part to its control and lists the material differences from the prototype.

Run `bun run preview:design` for an interactive design preview with an in-memory sample workspace. It uses the same Svelte views and Framework7 bundle as NeoCloud. For Vite hot reload with an existing NeoCloud node, set `NOTEBOOKS_API_ORIGIN` to the node origin and run `bun run dev`.

Notebooks stores its contents in its own NeoCloud Postgres schema. Its four agent routes are listed in the [agent requirements](requirements/designs/001-agent-notes.md).

Run the integration tests against a disposable app. The test creates and deletes a notebook.

```sh
NOTEBOOKS_TEST_API=http://127.0.0.1:8080/apps/notebooks/api/ python3 -m unittest discover -s tests
```

## Port status

This prerelease covers reading and writing, notebook creation and deletion, wiki links and title changes, tags, search, bookmarks and backlinks. API tests cover link rewrites outside code, agent append and search, and stale-write rejection. The approval evidence records the original browser comparisons. The Framework7 migration follows the same reading layouts.

Graph shows each note and groups reciprocal references as one line. Complete assistive-technology and touch verification and the entire failure-recovery matrix remain to be verified.

- [Requirements vault](requirements/index.md)
- [Approval evidence and comparison](requirements/approval/index.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
