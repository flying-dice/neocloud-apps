---
type: design
---

# Pages on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That decision replaces the Fleet UI Kit target, and [#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-pages/-/work_items/3) carries it out for Pages. The Apps launcher is the reference for the stack and its patterns.

The [approved iPhone and iPad card](../approval/index.md) still sets the layout, and desktop windows follow the iPad composition. Only the UI layer changed. The stories, decisions, provider API, data contracts, routes, quiet refresh, fixture provider and test IDs stay as they were, apart from the selector changes listed under [Tests](#tests).

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Pages needs: Dialog, Input, Popover, Popup, Preloader, Searchbar, Skeleton and Toggle. Chip, the state pill, needs only its stylesheet. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the card's tint as its primary colour.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package copy whose code the bundle carries, with its version and licence. A module counts towards the package directory of its last `node_modules` segment, so dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. The browser checks compare the notices with the lockfile. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Pages' own customisation. It sets Framework7 variables, such as the dark tint, the panes' surfaces, list metrics, the toggle's green and the chip's tone. It also styles product (`pg-`) classes: the pane grid, the globe tiles, the status callout and the rows' trailing column. Two product modifiers reach inside a Framework7 component: `.pg-fields` sets the sheet's labels in one column before their values, and `.pg-edit` lets Edit Site's 44-pixel target reach past its capsule. Neither restyles a Framework7 component class itself. The launcher's stack check confirms this, along with the exact package pins, no Fleet UI Kit left, `Framework7.use(Framework7Svelte)`, an iOS-theme App and no patched or copied Framework7. It needs a neocloud-apps checkout beside this repository: `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-pages`.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in each of the three panes | The sidebar's bar shows Pages. From 900 the list's bar shows Sites over its count, with search and Add Site, and the site's bar shows Site with Site actions. |
| Phone list bar | `Navbar` with the sidebar `Link` and Add Site `Link` | The window's name is centred between the two round buttons, as on the phone card, and the large title Sites sits under the bar. |
| Sections | menu `List` of `ListItem` links with an `Icon`, and the site count after Sites | |
| Server status | strong inset `Block` in the status's tone, with an `Icon` or, while working, a `Preloader` | It sits at the sidebar's foot from 900 and while the overlay is open, otherwise at the top of the pane in view. |
| Search | inline `Searchbar`, custom search, opened by the magnifier | The field is named Search Sites and limited to 200 characters. Framework7's Input module clears it with an input event, so its clear control also restores the list. |
| Sites | media `List` (inset on the phone, a menu list beside the sidebar) of `ListItem` links | Each row has the globe tile as its media, the folder in mono as its subtitle and the address in the tint, or why the site is not served, as its text. |
| Switch | `Toggle` in the row's trailing column, outside its link | With a provider that cannot switch, the row's trailing column shows On or Off instead. |
| Site | `BlockTitle`s over inset strong `List`s: the addresses as external links, the folder, and Site is on with its `Toggle` | The heading is the 48-pixel tile beside the name in the large title's type, with the state `Chip` under it. |
| Edit Site | small tonal round `Button` | |
| Site actions | `Popover` with a menu `List` | It holds Remove Site in red. |
| Add Site and Edit Site | `Popup` with Cancel, the title and Add or Save in its `Navbar`, `ListInput`s in one inset group, and a `BlockFooter` | The footer holds the hint, or the field's error in red (decision 011). Return in a field adds or saves. |
| Remove and Discard | `Dialog` with the safe choice first and the action in red | |
| Empty, failed and loading states | `Block` with an `Icon`, a heading, the message and a fill `Button`; Framework7's skeleton text and blocks while the first read is on its way | |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols and the Kit's Phosphor fallback. Most names translate directly, for example `globe`, `folder`, `pencil`, `trash`, `checkmark_circle_fill` and `arrow_up_right`. The nearest glyphs are:
  - `gear_alt` for `gearshape`;
  - `search` for `magnifyingglass`;
  - `sidebar_left` for `sidebar.left`;
  - `doc_text` for `doc.text`.

  The tiles are tinted glyphs over a pale fill of the tint, grey when the site is off. Framework7 Icons have no hierarchical (two-tone) symbols.
- **Bars.** The bars use Framework7's iOS bar metrics: 44-pixel items in Framework7's glass capsules. Beside the sidebar, search and Add Site share one capsule, where the iPad card draws a bare plus. Content scrolls under the bars behind Framework7's iOS scroll-edge fade, where the prototype's bars are opaque.
- **Switch.** Framework7's iOS toggle is 64 by 28 pixels, where the card's is 63 by 28. It is on in the card's green.
- **Search field.** Framework7's iOS search field is a 44-pixel glass capsule, where the prototype draws a 36-point filled field. Its clear control is Framework7's own and responds to pointer input only. A keyboard user selects the text and deletes it.
- **Sheet.** Framework7's popup fills the phone's screen and is a centred 630-pixel sheet on a tablet or desktop, where the prototype's form sheet sits at the top. The labels keep one column before their values.
- **Questions.** Remove Site and Discard Changes are both Framework7 dialogs. The prototype asks about discarding in an action sheet. The dialog keeps the question's words, Keep Editing as the safe choice and Discard Changes in red.
- **Site actions.** Framework7's translucent popover with its menu-list rows replaces the prototype's pull-down menu.
- **Type and metrics.** Framework7's iOS font stack, list row heights and paddings replace the prototype's measured values where the two differ by a few pixels. From 700 pixels the rows use the iPad card's denser type: the name at 15, the folder at 12 and the address at 13 pixels.
- **Selection.** Beside the sidebar the open site and section use Framework7's menu-list selection: a pale wash of the accent behind the row.
- **Loading.** Framework7's skeleton text and blocks replace the Kit's skeletons. They draw the card's first site and rows in the boxes the loaded ones take.

## Layout

The panes keep the card's proportions: dividers at 210 and 530 of 1032, scaled with the window. From 700 to 899 pixels a 320-pixel list sits beside the site. Under 700 pixels one pane shows at a time, with Back to Sites on the site. Under 900 the sidebar is a 280-pixel overlay opened from the list's sidebar button, over a scrim. A phone turned on its side (874 × 402) gets the two-pane layout. Settings and Server Log take the room of the list and the site. Beside the sidebar the list and the site sit on the window's surface, with the site's rows on the grouped fill, as on the iPad card. On the phone everything sits on the grouped canvas, with the rows on white islands.

## Keyboard and focus

- With its default keyboard setting, Safari leaves links, buttons and checkboxes out of the Tab order unless they set `tabindex`. `src/main.js` gives every link, button and checkbox without one `tabindex="0"`, the switches' Framework7 Toggle inputs included, and a switch with focus draws a ring. A disabled switch stays out of the Tab order because its input is disabled. Framework7 gives a disabled Link `tabindex="-1"` and ignores its click, then removes the attribute when the link is enabled again, so Pages puts it back. Framework7's Button shows `disabled` with a class alone, so Pages also disables the native button.
- Bar items are links with the button role. Rows and sections are links. A row is named by its name, folder and address line, and described by its state.
- The read-only state is passive. It stays out of the Tab order and answers a press across a centred 44-pixel area outside the row's link, so a tap on it opens nothing. Its accessible text stays "Site is On" or "Site is Off".
- Framework7 hides the toggle's native checkbox. In Pages it lies transparent over the toggle, 44 pixels tall, so a switch keeps its role, its name (Serve and the site's name) and Space.
- In the Site actions menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to Site actions.
- Escape answers an open question with its safe choice, otherwise cancels the sheet (asking first when something was typed), otherwise closes the sidebar overlay.
- While the sheet or a question is open, the window behind it is inert. Focus returns to the control that opened it once the window is live again.
- When a breakpoint change hides the focused control, focus moves to the title of the pane that now shows the same place. The Fleet UI Kit did this before. Pages now does it in `pages.svelte.js`.
- When a software keyboard shortens the window, the field being typed in scrolls back into view.

## Transient controls

The menu opens and closes without a transition. Pages removes its state only once Framework7 reports it closed, using the launcher's pattern. A menu dismissed or replaced while it opens therefore never receives a late transition callback after it is gone. A menu also closes when the window crosses a breakpoint.

The sheet and the questions use Framework7's transitions unless the person asks for reduced motion. The sheet stays in the page until Framework7 reports it closed, and the window behind stays inert until then, so it cannot be asked for again mid-close. A sheet cancelled before it has finished opening closes at once without a transition. A close that starts before a frame has drawn the opening runs no transition, so no `transitionend` would end it. An open sheet slides away, and if the end of that slide is never reported, Pages finishes the close after one second. A question closes at the start of its transition. A second Escape then goes to the sheet behind it. `test_capable_motion_rapid_dismissal_of_menus_sheets_and_questions` in `tests/browser/check_pages.py` runs these cases with motion allowed. `test_capable_motion_sheet_cancelled_as_it_opens_leaves_no_popup` cancels the sheet repeatedly at each point of its opening and once with no close transition.

## Tests

The browser checks keep their cases, fixtures and test IDs. Selectors that named Kit internals now name Framework7's: a toolbar glyph is `.icon`, a skeleton row is `.item-link`, and a switch's state is its checkbox's `checked`. The detail's skeleton Edit Site has its own test ID. New cases cover the five review sizes with every control inside the window, state kept across a rotation, the sheet above a software keyboard, rapid dismissal, the read-only state's hit area and the notices.

## Verification limits

The browser checks run in Chromium and WebKit with touch input, at the five review sizes and the prototype's 360 × 420 minimum. The software keyboard is simulated by shortening the window. The checks do not cover a physical iPhone or iPad, VoiceOver or a real on-screen keyboard. Headless WebKit screenshots do not render Framework7's `backdrop-filter` blur, so its glass bars, popovers and dialogs look see-through in those captures.

## Unshipped historical files

None ship. The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked. The Fleet captures in `requirements/designs/images/pages-fleet-*.png` stay unchanged as the record of the Fleet release. Packaging ships only `app/public` and the Luau modules.
