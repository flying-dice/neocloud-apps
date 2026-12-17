# Todos on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)). That decision replaces the Fleet UI Kit target ([#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-todos/-/issues/1)). The Apps launcher ([neocloud-apps!8](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/8)) is the reference for the stack and its patterns.

The [approved iPhone and iPad card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-03-migration-review/01-todos.png) and the [SwiftUI design](003-todos-os27.md) still set the layout. Desktop follows the iPad composition. Only the UI layer changed. The stories, decisions, API, polling, saving and Undo rules, test IDs and the browser fixture are as before.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Todos needs: Calendar, Dialog, Input, Popover, Popup and Toggle, plus the Skeleton styles. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the prototype's action colour (#005db5, #70b6ff in the dark) as its primary colour.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package whose code is in the bundle, with its version and licence. Each module counts for the package directory after its last `node_modules/`, so dom7's own `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 are both listed. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Todos' own customisation. It sets Framework7 variables, such as the list, navbar, calendar and toolbar metrics and the dark tint, and it styles product (`td-`) classes: the pane grid, the smart-list tiles, the todo rows' completion control, the composer, the empty states and the sheet. It does not restyle Framework7's component classes on their own. With a checkout of the launcher's branch beside this repository, `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-todos` checks the stack.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in Lists, Today and Todo | Bar items are `Link`s with Framework7 Icons. Lists and Todo centre their headings. Today's name is the bar's large title. |
| Smart lists | a `List` of `ListItem` links laid out two to a row | Each tile has its glyph in the system tint, its count and its name. The open one is washed in the accent. |
| My Lists | menu `List`; one `ListItem` link per list | The list's glyph in its colour as the media, the count as the after text, the open list selected. |
| New List | a `Link` in the Lists pane's bottom `Toolbar` | |
| Todo rows | media `List`; one `ListItem` link per todo | The list's name as the subtitle and the due day as the footer, the flag as the after. The completion control is a separate `Button` with the checkbox role in a 44-point target over the row's media space, so completing a todo never opens it. |
| Composer | an `Input` and a send `Link` in the Today pane's bottom `Toolbar` | Undo Delete with a Dismiss `Link` sits over it while a deletion can be undone (decision 005). |
| Todo | inset strong `List`s: the title and notes as textarea `ListInput`s, Due as a `ListItem` link, Flagged as a `Toggle`, List as the after text, and Delete Todo as a red `ListButton` | |
| Due Day | a `Popup` with a `Navbar` (Cancel, Save), tonal `Button`s for Today, Tomorrow and Next Week, Framework7's inline `Calendar` and Clear Date | |
| New List | the same `Popup` with Cancel and Add, a `ListInput` for the name and a Colour row that opens the colour menu | |
| List actions and colours | `Popover` with a menu `List` | List actions are `menuitem`s. The colours are `menuitemradio`s, with each colour's swatch and a check on the chosen one. |
| Delete List | `Dialog` with Cancel and Delete | Focus starts on Cancel. |
| Empty and failed states | `Block` with an `Icon`, a heading, the message and a fill round `Button` | |
| Loading | Framework7 skeleton text and blocks in the places of the tiles' counts, My Lists and the rows | |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols. The nearest glyphs are `calendar`, `calendar_badge_plus` (Scheduled; there is no calendar with a clock), `tray`, `flag` and `checkmark_circle` for the smart lists; `list_bullet` for My Lists; `circle` and `checkmark_circle_fill` for completion; `alarm` for an overdue day (there is no clock with an exclamation mark); `flag_fill`, `arrow_up_circle_fill`, `plus_circle`, `sidebar_left`, `chevron_left`, `ellipsis_circle` and `xmark` for the bars; and `list_bullet_below_rectangle` for Select a Todo (there is no checklist).
- **Bars.** Framework7's iOS bars are 76 px tall with their items in glass capsules, as on the iPhone card. From 700 px the items are drawn plain and tinted, as on the iPad card. Today's large title does not collapse on scroll: Framework7 does that only inside its router, which Todos does not use.
- **List actions.** The More button opens Framework7's popover menu next to it, with no Cancel row. A tap outside, Escape or Tab dismisses it. Framework7's iOS dialog draws the Delete List confirmation.
- **Due Day and New List.** Framework7's popup fills the phone's screen. From 630 px it is a centred sheet 420 px wide. Cancel and Save or Add sit in its bar. Framework7's calendar draws Sunday first and slides between months. Its arrows, its days and the quick choices are 44-point targets.
- **Colour.** New List's colour is a row with its swatch and name that opens the colour menu. The prototype uses a menu picker.
- **Type and metrics.** Framework7's iOS font stack and list paddings replace the prototype's measured values where the two differ by a few pixels. The card's proportions are kept: Lists and Today are 270 and 390 of 1032 and scale with the window, the Todo islands keep their 24 px radius and the rows keep the 44-point completion target.
- **Status bar.** The web viewport has no OS status bar, so content starts at the top of the window.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link and button without one `tabindex="0"`.
- Bar items, tiles and rows are links with the button role, so Space presses them as well as Enter.
- Framework7 removes the outline from links and buttons. Todos draws a 2 px accent ring inside every focused link and button.
- Framework7 hides the Toggle's checkbox. Flagged keeps it transparent over the toggle, so Tab and Space reach it as a switch, and the toggle shows the focus ring.
- Framework7's calendar draws its arrows and days without roles or a Tab stop. Todos makes them buttons. The days are named by their full date and marked pressed when chosen. No day is chosen while the todo has no due day, including after Clear Date. One day is in the Tab order (the chosen day, else today), and the arrow keys, Home and End move between the month's days.
- The Lists pane's New List toolbar and the board's composer come after their page content in the DOM, so Tab and screen readers meet them last, as on screen. Framework7 offsets only the page content that follows a bottom toolbar, so `src/style.css` sets the Lists pane's offset itself.
- New List's Add is a bar link, so the form also has a visually hidden default submit button. Enter in the name adds the list only while Add is available.
- In a menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to the control that opened it. Escape closes the front-most control first: the alert, a menu, then the sheet, then the Lists overlay.
- Closing a sheet or the alert returns focus to the control that opened it. Adding a list moves focus to its title.
- When a breakpoint change hides the focused control, focus moves to the control that now shows the same place. The todo's Back gives way to its heading, the Lists button gives way to the Lists heading from 900 px, and the Lists heading gives way to the Lists button below it. The Fleet UI Kit did this before. Todos now does it in `todos.svelte.js`.

## Transient controls

A menu opens and closes without a transition. Todos forgets a menu only once Framework7 reports it closed. A menu asked for while another is open waits for that one to close, and a breakpoint change closes it. Framework7 keeps a popover's outside-click handler until the popover closes, so a menu dismissed or replaced while it opens leaves nothing behind.

The sheet's popup carries a key. It closes once no form is shown, and it is unmounted only when Framework7 reports it closed. A form asked for while the popup closes opens a fresh popup. The alert checks whether it has closed before it acts. Reduced motion turns the transitions off. `test_rapid_dismissal_of_transient_controls` checks rapid dismissal with the transitions on.

Framework7 Svelte 9.4's `ListItem` draws its `rootStart` content twice and never draws `rootEnd`. The completion control uses the `root` slot, so it follows the row's link in the Tab order.

## Unshipped historical files

The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked.

The screenshots in `designs/images/todos-fleet-*.png` record the Fleet UI Kit build, and the [Fleet UIKit design](005-uikit-lit.md) describes it. Neither is shipped. They are kept unchanged. The Framework7 evidence for this change is attached to [#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-todos/-/issues/1) and its merge request.

## Verification limits

The browser checks run in emulated viewports in headless Chromium and WebKit, not on a physical iPhone or iPad. The software keyboard is approximated by a shorter viewport. Real iOS keyboard behaviour, touch latency, VoiceOver and the true safe-area insets are untested.
