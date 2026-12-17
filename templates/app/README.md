# NeoCloud application template

Use this GitHub template to create an independent NeoCloud app. The starter is a small Svelte 5 app on [Framework7 Svelte](https://framework7.io/svelte/introduction.html) in the iOS theme, with a Luau API behind it. It shows a list of sample items and each item's details: beside the list on tablets and desktops, and over it on phones, with Back. Use it to verify building, packaging, release and installation before writing product code.

## Initialise and develop

1. Select **Use this template** in GitHub and clone the generated repository.
2. Set `app`, `name`, and `description` in `app/neocloud.json`. The manifest supplies the archive prefix and catalog metadata. Declare only the platform modules and resource URI permissions that the application needs.
3. Replace the [starter requirements](requirements/index.md) with the app's vault. For a UI app, finish the reviewed SwiftUI prototype and target-device verification before building the web UI. [Product Requirements and UX Design](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
4. Put the Luau entry at `app/main.luau`, or point `entry` to its location. It answers the page's `api/` requests. The starter serves `GET /api/health` and the sample items at `GET /api/items`.
5. Build the page in `src/`, starting from the starter's list and item pages. `bun run build` writes it to `app/public/`, which Git ignores and packaging ships. [Design note: the Framework7 starter](requirements/designs/001-framework7-starter.md)

Install the pinned packages with the Node version in `.nvmrc`, then build and check the page. `bun run dev` serves it alone. Set `APP_API_ORIGIN` to a node running the app to answer its API requests there.

```sh
bun install --ignore-scripts
bun run build
bun run dev
```

Run the packager tests and build an archive locally with Python 3.9 or newer, after `bun run build`.

```sh
python3 -m unittest discover -s tests
python3 scripts/package_release.py v0.0.0-dev dist
```

Use `neocloud deploy app --url "$NEOCLOUD_URL" --grant-declared` against a scratch node where you can grant the declared modules. Open `/apps/<app>/` for the page, and query `GET /apps/<app>/api/health` to check the API. [NeoCloud manual](https://github.com/flying-dice/neoc/blob/main/crates/neocloud/README.md#the-catalog-apps-from-release-archives)

## Building the UI

- **The stack.** `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly in the workspace root's `package.json` catalog, as the Apps launcher pins them. `src/main.js` uses Framework7's lite core: add a component's module and stylesheet there when the app uses one.
- **The build.** `vite.config.js` builds one module and one stylesheet into `app/public/`, with `notices.txt`. The notices list every package copy whose code the bundle carries, with its licence. A nested copy counts by its own package directory, so dom7's ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. Packaging stops if the build is missing.
- **Same origin.** NeoCloud serves the page at `/apps/<app>/`, with or without the trailing slash. The page resolves its files and API against the mount, and loads nothing from another origin. It sets no Content Security Policy, and NeoCloud sends none.
- **Phone collections.** Give the current collection one large leading heading. Set Navbar `title` to its short text for the collapsed state and put the semantic heading in `titleLarge`. A routed View handles scrolling. In a static pane outside a View, attach `{@attach compact ? collectionTitle : undefined}` from `src/collection.js` to the Navbar while large titles are enabled. Check the expanded title, scroll past the first row, return to the top and rotate. Keep the title clear of the window button in each state.
- **Rows and actions.** Use inset groups for related settings or date sections, plain lists for a single continuous collection and section headings for real groupings. Place a collection count beneath its title when helpful. Keep persistent phone search beside Compose when both are primary actions. Use inline labels for detail screens and split panes. A board or document with a prominent name in its content needs only a compact navigation bar.
- **The shared iOS frame.** Keep the `src/ios.css` import between Framework7 and your app styles. Use a Framework7 Navbar with `left`, `title` and `right` slots. Use `large` with `titleLarge` and set `withNavbarLarge` on the Page for a large heading. Bind both to the same condition when the layout changes on rotation. Omit an unavailable action's slot to avoid an empty glass button. Use List for plain rows and mediaList for subtitle rows. Let the content determine additional height. Apps recognises the bundled theme on load. It owns the status inset and the fading centre menu. Keep the trailing action for the app. A direct visit keeps the device inset. The starter browser tests cover the resulting title, back target and first row. To update sibling checkouts, edit the starter copy and run `node scripts/sync-ios.mjs --write`, then check with `node scripts/sync-ios.mjs`. No shared server or additional package is required.
- **Empty states.** Use `EmptyState.svelte` for an empty collection, an unsuccessful search or a failure. Pass the heading and message as text, and reserve the action for recovery such as Retry. The component handles wrapping, native disabled state and the scroll area. For a symbol, pass a `symbol` snippet, such as an inline SVG. `glyph` names a [Framework7 Icons](https://framework7.io/icons/) ligature, and it draws only when the app bundles that font. The starter pins `framework7-icons` (5.0.5) and declares the WOFF2 font and the `.f7-icons` rule in `src/style.css`. Vite includes its licence in the notices and inlines the font because NeoCloud’s app storage keeps UTF-8 assets only. `tests/unit/build.test.js` fails if code in `src/` names a glyph, in any syntax, without the font.
- **Creation on phones.** Keep the empty state descriptive. In a Page with `pageContent={false}`, place `CollectionToolbar` before `PageContent`. Pass an optional `search` snippet containing `CollectionSearch` and render a single named Framework7 Link with an icon as the toolbar child. Keep this action in the same place as the list fills. Respect permissions and hide it when unavailable. All apps use the shared blue in `ios.css`.
- **Collection search.** Install Framework7's Searchbar and Input modules and their CSS as described in `src/main.js`. Place a count with class `nc-count` below the title. Use `nc-search-inset` for inline search on wider layouts. If a field with a built-in clear button moves between layouts, attach `{@attach restoreSearch}` from `src/restoreSearch.js` to `CollectionSearch` so the existing query can be cleared after rotation. Keep filters and accessible naming in the app. The sync script checks these components in each app that bundles them.
- **Checks.** `tests/unit/` checks the stack, the built page and the notices. `tests/browser/check_starter.py` exercises the packaged page in Chromium and WebKit against a fixture API: phones, tablets and desktops, light and dark, touch and keyboard. [Browser checks](tests/browser/README.md)

## Release and install

Push a new `vX.Y.Z` tag. GitHub Actions runs the checks and publishes `<app>-X.Y.Z.tar.gz` using its repository token. A tag such as `v0.1.0-rc.1` publishes a prerelease.

In NeoCloud, choose **Projects → Add from releases**, select **GitHub**, enter your repository and set the asset pattern to `<app>-*.tar.gz`. NeoCloud can read public repositories anonymously within GitHub’s rate limit. A token with read access to repository contents raises that limit. For a private repository, give NeoCloud a token with read access to its contents. Accept the app's declared modules on first install.

## Component development

Use the Node version in `.nvmrc` and run `bun install --ignore-scripts` in this repository, as in the setup above. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. Where `CI=true` (GitHub Actions, GitLab CI) it also installs their system libraries, which a fresh runner lacks. On a fresh Linux host, run `bunx playwright install-deps chromium webkit` once first, because that step needs root. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.

From a directory of sibling NeoCloud checkouts, run `node scripts/check-components.mjs` in the starter to compare tool versions, shared configuration and the production Framework7 imports used by each preview.
