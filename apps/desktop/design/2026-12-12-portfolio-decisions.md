# Portfolio design decisions, 12 December 2026

> **Superseded.** History from the Framework7 migration. The apps are now built as `.claude/skills/neocloud-apps-skill/` describes; this no longer governs any app.

The product owner made these decisions for all fifteen NeoCloud product apps. They extend the [approved migration designs](2026-12-03-migration-review/README.md), which define the iPhone and iPad baselines.

## Desktop follows the approved iPad composition

The approved packet has no desktop pictures. A desktop window uses the approved iPad composition, scaled up with the app's proportional pane widths. Pane order, titles, toolbar placement and grouping match the iPad card. The legacy native desktop windows, with their wider leading panes and centred toolbar titles, are historical references only. They no longer govern placement.

A reviewer judges desktop conformance against the iPad card at the nearest equivalent width.

### Pane widths

Pane widths are a per-card value. Each app measures its card's dividers at 1032 points and sets its pane widths to the same proportions. Narrower and wider windows scale from that measurement.

## A function the card does not draw

The card governs what is visible. A story or decision governs what the app can do. When a story needs a function that the card shows no control for, the app reaches the function through a control the card already draws, usually its More menu or the item's own detail. It does not add a button, a bar item or a row action that the card lacks. A visual treatment that only a test or a design note asks for, such as striking through a finished task, follows the card. Where a story's wording itself requires a visible difference, the app records a design note for the product owner.

## Product owner rulings, 13 December 2026

- **Controls a story needs that the card does not draw** stay visible: search on the Skills and Pages iPad lists, Terminal's More button, Edit and More on the Skills phone reader, and the Notebooks list's More menu at 834. Each app records a design note naming the story. This narrows "A function the card does not draw" for these cases.
- **A story's rule beats the card's sample content.** Tags stay in name order (Skills story 012, Notebooks story 006) and Containers says "This Node" rather than "This Mac". Each app records a design note naming the story.
- **Pane widths scale with the window.** Per-card width hooks are proportional to the 1032 card (`calc(100vw * <card px> / 1032)`), with no cap below 1600.
- **Terminal keeps light chrome in the light appearance** (Terminal decision 004). The card's navy chrome applies to the dark appearance.
- **Colours follow the Swift design.** Apps use the approved cards' and prototypes' colours exactly. Contrast measurement is not a review criterion.

## Every app is a Svelte app on Framework7

*Product owner, 14 December 2026 ([neocloud-apps#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/issues/1)). This supersedes the earlier decision that every app consumes the shared Fleet UI Kit (`uikit-lit`).*

Each app is a small Svelte 5 and Vite app on the official `framework7` and `framework7-svelte` packages with the iOS theme. The Apps launcher is the portfolio's shared example: its `package.json` and lockfile pin the stack, and its [design note](2026-12-13-svelte-launcher.md) shows the setup.

- **Exact versions.** `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly with a committed lockfile. Every migrated app uses the launcher's versions.
- **Setup.** Mount with Svelte 5's `mount`, call `Framework7.use(Framework7Svelte)` and render an `App` root with `theme="ios"`. Prefer Framework7's lite core with only the modules the app uses.
- **Bundled locally.** Framework7, its CSS and any icon font ship in the app's build, with their licence notices. No CDN. The existing CSP and same-origin behaviour stay.

## App styling matches the prototype's own customisation

The Swift prototypes each copy the same design layer: colour and type tokens, navigation bar, sections, rows, search field, empty state, alerts, sidebar and content columns, banners and toasts. On the web that layer is Framework7's iOS theme. An app keeps its prototype's aesthetic, hierarchy, grouping, colours, typography, icons, safe areas and proportional panel layout, and expresses them with Framework7 components and theme variables. Native Framework7 metrics may differ from the prototype's; an app records material differences in a design note. Its own CSS may express only what its prototype customises for that app, through Framework7's variables or a product modifier class, not by restyling Framework7's component classes.

## Moving an app to Framework7

Each app moves in its own change, one at a time, while the others stay on the Fleet UI Kit.

1. Replace `uikit-lit` throughout the working app: the dependency, build hooks, imports, `ui-*` elements, Kit CSS recipes and bundled Kit assets. A wrapper around Kit elements or a CSS-only restyle is not a migration, and no Kit styles or components are copied.
2. Use real Framework7 Svelte controls (Page, Navbar, List, Searchbar, Popover, Sheet, Button and the like). Keep the app's domain code and behaviour, and its story-required controls.
3. Update notices, architecture guidance, packaging, checks, selectors and tests. Keep the regression coverage.
4. Cover the light and dark appearances at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900 and the prototype's breakpoints: touch, keyboard focus, scrolling, state retention, transitions and the software keyboard.
5. Leave legacy assets that cannot be removed within Barricade's diff limits unused and unshipped, and document them.

The launcher opens every app in an iframe at its same-origin path, so apps on either stack keep working beside each other during the transition.

`scripts/check-fleet-reuse.mjs` in this repository checks the stack. Run it from a directory holding the app checkouts. It checks every migrated app strictly against the launcher: exact pins and lock integrity, no Fleet UI Kit left, the iOS `App` and plugin, no copied or patched Framework7, and no restyled Framework7 component classes. Apps not yet migrated are listed. `--all-migrated` fails while any remain, and `--self` checks the launcher alone, as its CI does.

## Provider-limited states are built against fixtures

Some approved states depend on platform capability that does not exist yet ([NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614) to [NEOC-618](https://flying-dice.atlassian.net/browse/NEOC-618)). Each app builds those states in its UI and proves their layout against the approved design with a fixture provider. Without the capability, the app keeps its explicit unavailable state. The live wiring stays tracked in those tickets.

## Installed iOS framing

The `neocloud-app-template` starter owns the shared Framework7 iOS metrics in `src/ios.css`. Import this file after Framework7 and before product styles. Run `node neocloud-app-template/scripts/sync-ios.mjs` from sibling checkouts to check parity. Use `--write` to propagate an intentional change. Each app bundles the result and can start independently.

Apps reads the same-origin document’s `--nc-frame-version: 1` opt-in on load. It sets `data-nc-frame` to `phone` or `window` and updates it in place on rotation. The launcher owns the top inset and the 44-point window button. On phones the app reserves the trailing slot with an 8-point gap. Floating windows live inside the desktop safe area. Unversioned apps keep a separate bar. Use the Framework7 Navbar title, titleLarge, left and right slots so generated apps need no registration with the layout code.
