---
type: design
---

# Processes on Framework7 Svelte

The product owner chose Framework7 Svelte with its iOS theme for every NeoCloud app on 14 December 2026 ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7), [issue #2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-processes/-/work_items/2)). That choice supersedes the Fleet UI Kit requirement in the [NeoCloud migration design](003-neocloud-migration.md). The window still follows the [approved card](images/approved-os27.png), and the desktop follows its iPad composition. The data contract, routes, states, stories and decisions are unchanged. Only the UI layer moved.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly in `package.json`, with the lockfile. These are the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` installs Framework7's lite core with only the Panel, Searchbar, Popover and Dialog modules, then calls `Framework7.use(Framework7Svelte)` and mounts the app with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the card's purple as its primary colour. The Chip, Progressbar and Skeleton stylesheets are bundled without their scripts.
- Everything is bundled locally. The Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet, because NeoCloud's source storage keeps UTF-8 files. `notices.txt` lists every package copy whose code the bundle carries, by its own package directory, with its licence. dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. The browser checks assert both.
- **Same origin and CSP.** The page sets no CSP, and NeoCloud sends none. The bundle has no `eval` and loads nothing remotely. The checks fail on any request outside the app's origin. Framework7 inserts one `<style>` element for its theme colours. Endings are still sent only by the same-origin client, with the `X-Processes-Request` header.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Sidebar | `Panel` (left, cover) with a `View`, `Page`, `Navbar` and a menu `List` | Docked from 900 points. Below 900 it is a drawer over the list, with Framework7's backdrop. The Panel is created on its element directly, because framework7-svelte 9.4.0's Panel keeps its docked class after the breakpoint changes back. |
| Panes | `Views` with two `View`s, each a `Page` with a large `Navbar` | The list and the inspector are side by side from 700 points and shown one at a time below 700. This Machine takes the whole width. |
| Search | `Searchbar`, inline, custom search, no backdrop | Clear is Framework7's own span. The app gives it the button role, a name and the Tab order while the field has text. |
| Sort, Refresh, sidebar toggle | `Button` (round) with an `Icon` | These keep the card's glass look through Framework7's button variables and the `processes-glass` modifier. |
| Sort By, Refresh Every | `Popover` with a menu `List` | The choices are `menuitemradio`s with the current one checked. The arrow keys, Home and End move between them, Enter or Space chooses, and Escape or Tab closes the menu. The menu opens and closes without transitions, so a menu dismissed while it opens cannot receive a late callback. |
| Rows | `List` (strong, inset, dividers) with `ListItem` links | The tile is in the media slot, the PID and user are in the footer, and CPU and memory are in the after slot. Each row is named as name, PID, user, CPU and memory. |
| State pill | `Chip` with an `Icon` | The tone comes from Framework7's chip variables. |
| Terminate, Force Terminate | `Button` (round, tonal, red) | These are real `<button>`s, disabled with the reason beside them (decision 005). |
| Facts, Usage, Identity | `BlockTitle` and `List` with `ListItem` title and after | The parent and children are `ListItem` links. |
| Command | `Block` (strong, inset) | A monospaced line that wraps anywhere. |
| Usage tiles | `Block` (strong, inset) with a `Progressbar` | Two tiles per row. Each bar has the `progressbar` role and its value. |
| Confirmation | `Dialog` | This is an iOS alert, with Cancel leading and the confirming answer trailing (decision 003). Framework7 draws its buttons as spans, so the app gives them the button role and the Tab order. |
| Loading | Skeleton text and blocks | Placeholders sit in the boxes the reading then takes. The checks compare the boxes before and after loading. |
| Unavailable states | `Block` with an `Icon` and a `Button` | These are No Results, No Processes, Couldn’t Read the Machine with Try Again, and No Process Selected. |

The app's CSS sets Framework7's variables and styles its own `processes-*` classes. It does not restyle Framework7's component classes.

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols and the Kit's Phosphor fallbacks. Most names map directly, with dots replaced by underscores. These take the nearest glyph: `cpu` draws `gauge`, `memorychip` draws `rectangle_grid_3x2`, `internaldrive` draws `archivebox`, `arrow.triangle.2.circlepath` draws `arrow_2_circlepath`, `terminal` draws `greaterthan_square`, `magnifyingglass` draws `search` and `questionmark.circle.fill` draws `question_circle_fill`. An unknown provider symbol draws `square_stack_3d_up` ([src/icons.js](../../src/icons.js)).
- **Large titles.** The panes use Framework7's iOS large navbar, with titles leading as on the card. On a phone or tablet, the sidebar toggle sits on the large title's line, as on the iPhone card. On a phone, the inspector's Back is a bar link with the list's name beside the chevron.
- **Search field and glass controls.** Framework7's iOS searchbar draws its own glass edge and shadow. The field keeps the card's height, 44 points, and its placeholder.
- **Menus.** Framework7's iOS popover is a translucent surface with its own corner radius and menu-list metrics. The menu's title is a caption over the choices, and the checkmark leads.
- **The confirmation.** This is Framework7's iOS alert rather than the Kit's sheet. The title, the copy, the button order and the default answer are unchanged.
- **Drawer.** Below 900 points, the sidebar is Framework7's cover panel, `min(320px, 85vw)` wide, over a dimmed backdrop.
- **Type.** Text uses Framework7's iOS font stack at the card's sizes: 15-point row titles, 12-point footnotes and a 17-point CPU reading.

## Keyboard and focus

macOS WebKit leaves links and buttons without a `tabindex` out of the Tab order. Every control sets one: rows, sections, bar buttons, Clear, menu triggers, the dialog's buttons and the parent and child links. A disabled control is a disabled `<button>`, or a link with `aria-disabled` and `tabindex="-1"`. The checks assert both rules on the live page. Tab follows the panes in order: the sections, the refresh interval, the search field, Sort, Refresh, the rows, and then the inspector's actions.

Focus moves to the inspector's heading when a row opens, and back to the row on Back. It moves into the drawer on its Back control, and back to the toggle when the drawer closes. A menu returns focus to its trigger. The alert takes focus as it appears, on Cancel for Force Terminate and on the confirming answer for Terminate. It returns focus to the button that opened it, or to the inspector's heading while that button is disabled. When a resize hides the focused control, focus moves to the control that takes its place (`src/focus.js`).

## Verification and limits

`tests/browser/check_processes.py` and `tests/browser/controls.py` run in Chromium and WebKit against the sealed release. They cover the layouts at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376, 1280 × 900, 360 × 420 and both sides of the 700 and 900 breakpoints, in light and dark. They also cover a long command line, rapid dismissal of the menus, the drawer and the alert, the Tab order and disabled states, and focus after each transition. The software keyboard, VoiceOver, macOS Safari and physical iPhone and iPad hardware were not tested. Playwright's WebKit on Linux stands in for Safari.

## Historical files

The Fleet UI Kit captures in [images/](images/) (`processes-fleet-*.png`) and the earlier prototype renders stay unchanged at their Git paths as the record of the earlier revisions. They are requirements material and are not packaged. New evidence is attached to the merge request.
