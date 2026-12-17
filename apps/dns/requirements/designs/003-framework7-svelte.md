# DNS on Framework7 Svelte, 14 December 2026

The product owner chose Framework7 Svelte with its iOS theme for every NeoCloud app ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7), [neocloud-dns#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-dns/-/work_items/3)). This supersedes the Fleet UI Kit requirement in [approved.md](approved.md). The [approved card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-03-migration-review/12-dns.png) and the [prototype](../prototype/Dns.swift) still govern the look. The data contract, routes, states, workflows and test IDs stay as they were. Only the UI layer changed.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly in `package.json`, with the lockfile. The lock entries match the launcher's. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` installs Framework7's lite core with only the Dialog, Input, Popup, Searchbar, Skeleton and Toggle modules, then `Framework7.use(Framework7Svelte)`, and mounts the app with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"` and `darkMode="auto"`.
- Everything is bundled locally. The Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package the bundle carries with its licence. Each copy counts by its own package directory, so dom7's nested ssr-window 4.0.2 appears beside the root ssr-window 5.0.1.
- **CSP and same origin.** The page keeps its Content Security Policy: hashed inline scripts, same-origin assets, `style-src 'unsafe-inline'` for the `<style>` Framework7 writes its theme colours into, and `font-src data:` for the inlined font. The API stays at the app's own `api/` path.
- The Fleet UI Kit is gone: its dependency, build hooks, imports, custom elements, recipes, Phosphor glyphs and notices. Nothing of it was copied. No historical Kit file is tracked in this repository, so nothing unshipped is left behind.
- `@phosphor-icons/core` was used only to register glyphs with the Kit, so it is removed too.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `Navbar`, `PageContent` | Each pane is a page with its own bar. A large title (`page-title`) sits under the round bar buttons, as on the card. A setting's editor and the Add sheet centre their title between Back or Cancel and Save, Connect or Add. |
| Round bar buttons | `Link` (icon only) with `Icon` | Sidebar, Add Name, Back to Names and Back to Settings. |
| Sidebar, Names | `List` (menu list, media list) with `ListItem` links | The chosen section and name have the tint's wash. On the phone the rows are a plain stack with chevrons. |
| Search | `Searchbar`, inline, custom search | It filters names and addresses as before. The field keeps a flat fill and 22-pixel corners through Framework7's searchbar variables, without the iOS glass edge. |
| Groups | `List` (inset, strong), `BlockTitle`, `BlockFooter` | Overview, Settings, the detail, Log and the sheet. |
| Fields | `ListInput` | The key sits in a 96-pixel column before the value, as in the prototype's FieldRow (112 for Docker's engine). |
| Switches | `Toggle` | DNS Server, Log Every Question and Every Name Under It. The checkbox is named, has the `switch` role and lies transparent over the toggle, so it keeps its 44-pixel target, Space and a focus ring. |
| Add sheet | `Popup` | Cancel, New Name and Add in its bar. It opens on its first field. |
| Discard question | `Dialog` | See below. |
| Delete, Retry, empty-state actions, Undo | `Button` | Delete is a red tonal capsule with the trash glyph, as on the card. |
| Loading | Skeleton classes | The sidebar's status, the count, the rows and the log keep the shape of what they stand for. |

### Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols the Kit drew. `waveform`, `globe`, `text_alignleft`, `gear_alt`, `number`, `arrow_up_right_circle`, `nosign`, `trash`, `arrow_uturn_left` and `exclamationmark_triangle_fill` correspond directly. These take the nearest glyph: `flowchart` for `point.3.connected.trianglepath.dotted` (as in Services, Containers and Notebooks), `cube_box` for `shippingbox` and `list_bullet` for `list.bullet.rectangle`.
- **The Discard question** is a Framework7 Dialog with its two choices stacked, Discard Changes in red over Keep Editing in bold. The prototype draws an action sheet. Framework7's Actions draws its choices as `div`s that no keyboard reaches, while the Dialog's choices are buttons. Keep Editing is the safe choice and takes focus. Tab moves between the two choices, and Escape keeps editing.
- **Metrics.** Bars, rows, the popup and the dialog use Framework7's iOS metrics: its 44-pixel round glass bar buttons, its row padding and its 13-pixel inset-group corners. Type follows Framework7's iOS stack at the prototype's sizes where DNS sets them: names at 17 (13 on the iPad card), addresses in mono at 15 (11), footnotes at 13.
- **Desktop** follows the iPad composition, with the card's dividers at 192 and 522 of 1032 scaled to the window.

## Layout

- From 900 pixels the sidebar, the list and the detail sit side by side, at the card's proportions.
- From 700 to 899 the list (34 %, between 280 and 340 pixels) sits beside the detail. The sidebar is a 280-pixel overlay opened by the list's round button.
- Under 700 one pane shows at a time, and the sidebar is the stack's first pane.
- Overview and Log take the list's and the detail's room. A board that did not load fills the window, without the sidebar.
- Each pane reaches the screen's edges. Framework7's safe-area insets keep its bars and rows clear of the notch and the home indicator.

## Keyboard, focus and dismissal

- macOS Safari's default keyboard setting skips links, buttons and checkboxes without a `tabindex`. `src/main.js` gives every one a `tabindex`, the switches' checkboxes included. It also puts one back when Framework7 removes it from a re-enabled Link. A disabled Link or Button leaves the Tab order and says it is disabled.
- A breakpoint change that hides the focused control moves focus to the title of the pane showing the same place. A control inside the closed sidebar overlay counts as hidden as soon as the overlay closes, before its slide ends.
- The Add sheet is cancelled, discarded or added at any point of its opening or closing without leaving a popup, dialog or backdrop behind. A close asked for before Framework7 has drawn the sheet ends it at once, and a slide whose end is never reported is finished after one second. Focus returns to Add Name, or goes to the added name's title once the window behind is no longer inert. Each Discard question takes its test IDs away when it starts to close, so the next one is the only match.
- Escape answers the question with Keep Editing, then cancels the sheet, then closes the sidebar overlay.
- A software keyboard that shortens the window keeps the field being typed in visible.

## Verification

Run `npm run ci:ui` for the Storybook build and Playwright examples described in the [component model](component-model.md). GitLab repeats this in the component-tests job.

`tests/browser/check_dns.py` runs in Chromium and WebKit:

- every earlier case, at the same sizes;
- keyboard order and disabled states (`check_keyboard`, `check_provider_keyboard`);
- rapid dismissal and the focus handoff with Framework7's transitions on (`check_motion_*`);
- the review sizes 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900 and the breakpoints 699, 700, 899 and 900 in both appearances (`check_review_sizes`);
- the notices (`check_notices`).

Physical devices, VoiceOver and macOS Safari's own keyboard setting were not available. Sizes, touch and the software keyboard are emulated.
