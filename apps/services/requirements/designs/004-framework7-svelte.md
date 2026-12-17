---
type: design
---

# Services on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That decision replaces the Fleet UI Kit target ([#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-services/-/work_items/1)). The Apps launcher is the reference for the stack and its patterns.

The [approved iPhone and iPad card](003-neocloud-migration.md) still sets the layout, and desktop windows follow the iPad composition. Only the UI layer changed. The stories, decisions, provider API, data contracts, routes, refresh, fixture provider and test IDs stay as they were.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Services needs: Input, Popover, Preloader, Searchbar and Toggle. Chip, the state pill, needs only its stylesheet. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the shared iOS blue for controls.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package copy whose code the bundle carries, with its version and licence. A module counts towards the package directory of its last `node_modules` segment, so dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. The browser checks compare the notices with the lockfile. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Services' own customisation. It sets Framework7 variables, such as bar title size, list metrics, chip colours and menu selection. It also styles product (`sv-`) classes: the pane grid, state tiles, pills and words, and the detail's value column. It does not restyle Framework7's component classes. The launcher's stack check confirms this, along with the exact package pins, no Fleet UI Kit left, `Framework7.use(Framework7Svelte)`, an iOS-theme App and no patched or copied Framework7. It needs a neocloud-apps checkout beside this repository: `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-services`.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in each of the three panes | The large titles Services and Service sit in their bars beside Filters and More, as the cards draw them. The phone's service page has Back and More in its bar and its large title below. |
| Filters | `List` (menu list from 700, inset on the phone) of `ListItem` links with an `Icon` and the count | The sidebar's bar shows the app's tile and name. The service manager sits at the pane's foot. |
| Search | inline `Searchbar`, custom search | The field is named Find a service and limited to 200 characters. The query follows the field's input event. Framework7's Input module clears the field with an input and a change event, so its clear control also restores the list. |
| Services | inset media `List` (menu list from 700) | Each row is a `ListItem` link with the state tile as its media, the description as its subtitle, the reading as its text and the start mode as its footer. On the phone the state `Chip` and a chevron trail the name. |
| State pills | `Chip` with the state's glyph and word | |
| Busy | `Preloader` | Shown in the row and the service's header while the operating system works. |
| Start or Stop, Restart | small round `Button`s, filled and tonal | |
| More, Restart Policy | `Popover` with a menu `List` | More holds Restart. Restart Policy's choices are `menuitemradio`s, the current one checked. |
| Start Automatically | `Toggle` | |
| Description | a `ListItem` link that opens a `ListInput` in place (decision 010) | Return saves, Escape puts the saved text back. |
| Settings, Definition | inset strong `List`s under `BlockTitle`s | Values wrap in the row's trailing 186 pixels; definition paths use a monospace font. |
| Stale reading | strong inset `Block` with a tonal Try Again `Button` | |
| Empty, loading and failed states | `Block` with an `Icon` or `Preloader`, a heading, the message and a fill Try Again `Button` | |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols and the Kit's Phosphor fallbacks. Most names translate directly, for example `play_circle` and `exclamationmark_triangle_fill`. The nearest glyphs are:
  - `gear_alt` for `gearshape` and `gearshape.2`;
  - `flowchart` for `point.3.connected.trianglepath.dotted`;
  - `floppy_disk` for `externaldrive`;
  - `search` for `magnifyingglass`;
  - `hand_point_left` for `hand.point.up.left`;
  - `question` and `question_circle_fill` for the question marks.

  A reading's own tile glyph is drawn only when it names one of the card's symbols. Otherwise the state's glyph is used, because Framework7 Icons draw an unknown ligature's name as text. The tiles are tinted glyphs over a pale fill of the state's tone. Framework7 Icons have no hierarchical (two-tone) symbols.
- **Bars.** The bars use Framework7's iOS bar metrics: 76 pixels tall with 44-pixel items. Filters, More and Back sit in Framework7's glass capsules, as on the cards. Content scrolls under the bars behind Framework7's iOS scroll-edge fade, where the prototype's bars are opaque.
- **Search field.** Framework7's iOS search field is a 44-pixel glass capsule, where the prototype draws a 36-point filled field. Its clear control is Framework7's own and responds to pointer input only. A keyboard user selects the text and deletes it.
- **Toggle and menus.** Framework7's iOS toggle is 64 by 28 pixels. The Restart Policy and More menus use Framework7's translucent popover with its menu-list rows, where the prototype uses a pull-down menu.
- **Type and metrics.** Framework7's iOS font stack, list row heights and paddings replace the prototype's measured values where the two differ by a few pixels. Inset lists keep Framework7's rounded corners. From 700 pixels the rows use the iPad card's denser type: the name at 15, the description at 13 and the reading at 12 pixels.
- **Selection.** From 700 pixels the selected filter and service use Framework7's menu-list selection: a pale wash of the accent behind the row.
- **Stale notice.** A stale reading appears in a strong inset block above the list with a Try Again button, where the Fleet build used a section footer.
- **Actions.** Start, Stop and Restart are native buttons in the shared blue in both appearances. For contrast (WCAG AA), the pale Restart's label takes the blue's shade in light, and the filled Start or Stop takes dark ink in dark, as the shared empty state's action does.

## Layout

The panes keep the card's proportions: dividers at 225 and 560 of 1032, scaled with the window. From 700 to 899 pixels a 320-pixel list sits beside the service, and the filters open as a 280-pixel overlay from the Filters button. Under 700 pixels one pane shows at a time, with named Back controls. A phone turned on its side (874 × 402) gets the two-pane layout. Until the first reading arrives, or when no service manager answers, the list's state fills the window.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link and button without one `tabindex="0"`.
- Bar items and Restart Policy are links with the button role. Rows, filters and menu choices are links.
- In a menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to its button.
- Escape closes the filters overlay.
- Framework7 hides the toggle's native checkbox. In Services, it lies transparent over the toggle, so Start Automatically keeps its role, name and Space key.
- When a breakpoint change hides the focused control, focus moves to the title of the pane that now shows the same place. The Fleet UI Kit did this before. Services now does it in `services.svelte.js`.
- When a software keyboard shortens the window, the field being typed in scrolls back into view.

## Transient controls

A menu opens and closes without a transition. Services removes the menu's state only once Framework7 reports the menu closed, using the launcher's pattern. A menu dismissed or replaced while it opens therefore never receives a late transition callback after it is gone. A menu also closes when the window crosses a breakpoint, because its place belongs to the layout it opened in. `rapid_dismissal` in `tests/browser/check_services.py` covers these cases with motion allowed for the rest of the UI, such as the filters overlay. The menus themselves never animate.

## Verification limits

The browser checks run the five review sizes in Chromium and WebKit with touch input. The software keyboard is simulated by shortening the window. The checks do not cover a physical iPhone or iPad, VoiceOver or a real on-screen keyboard.

## Unshipped historical files

None ship. The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked. The Fleet captures in `requirements/designs/images/` stay unchanged as the record of the Fleet release. Packaging ships only `app/public` and the Luau modules.
