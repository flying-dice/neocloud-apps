---
type: design
---

# Containers on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That decision replaces the Fleet UI Kit target, and [#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-containers/-/work_items/2) carries it out for Containers. The Apps launcher is the reference for the stack and its patterns.

The [approved iPhone and iPad card](003-neocloud-migration.md) still sets the layout, and desktop windows follow the iPad composition. Only the UI layer changed. The stories, decisions, provider API, data contracts, routes, live reads, fixture provider and test IDs stay as they were, apart from the selector changes listed under [Tests](#tests).

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Containers needs: Dialog, Input, Popover, Popup, Preloader, Searchbar, Skeleton and Toggle. Chip, the state pill, needs only its stylesheet. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the card's tint as its primary colour.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package copy whose code the bundle carries, with its version and licence. A module counts towards the package directory of its last `node_modules` segment, so dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. The browser checks compare the notices with the lockfile. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Containers' own customisation. It sets Framework7 variables, such as the dark tint, the panes' surfaces, list metrics, the toggle's tint and the chip's tone. It also styles product (`ct-`) classes: the pane grid, the cube tiles, the state pills, the rows' trailing column and the log console. One product modifier reaches inside a Framework7 component: `.ct-fields` sets the sheets' labels in one column before their values. It does not restyle a Framework7 component class itself. The launcher's stack check confirms this, along with the exact package pins, no Fleet UI Kit left, `Framework7.use(Framework7Svelte)`, an iOS-theme App and no patched or copied Framework7. It needs a neocloud-apps checkout beside this repository: `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-containers`.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in each of the three panes | The sidebar's bar shows the cube tile and Containers. The list's bar shows Containers (or the place's name), and the inspector's bar shows Container with More. |
| Phone list bar | `Navbar` with the large title and the New Container `Link` | As on the phone card, the title is in large-title type, level with New Container. |
| Places | menu `List`s of `ListItem` links with an `Icon` and their counts: All Containers, the Compose stacks under their footnote heading, then a hairline over Images, Volumes, Networks and Recipes | |
| Docker in use | footnote text and a `Link` at the sidebar's foot | Choose Another Docker… with a provider that can connect; the operator's scope otherwise. |
| Place bar | the sidebar `Link` (a plain label from 900), and New Container or New recipe, or on the phone the Docker in use, at its end | |
| Search | inline `Searchbar`, custom search | The field is named Find a container and limited to 200 characters. Framework7's Input module clears it with an input event, so its clear control also restores the list. |
| Containers | inset strong media `List` of `ListItem` links (a menu list beside the sidebar, for its selection) | Each row has the cube tile as its media, the image in mono, the state in its tone and Docker's status and ports. On the phone the state is a `Chip` after the name, with a chevron. |
| Run switch | `Toggle` in the row's trailing column, outside its link; a `Preloader` while that container changes | Only beside the sidebar and with a provider that can start and stop. |
| Container | the 54-pixel tile beside the name, image and stack, with the state `Chip` at the end | |
| Stop, Start and Restart | small tonal round `Button`s | |
| More | `Popover` with a menu `List` | It holds Stop or Start and Restart. |
| Logs and Details | strong `Segmented` with two `Button` tabs | A tab list: the arrow keys, Home and End move between them. |
| Recent output | the card's navy console island | Its lines in mono, the time grey and the level in its colour. |
| Details | `BlockTitle`s over inset strong `List`s of `ListItem` values | |
| New Container, Choose Docker and the recipe editor | `Popup` with Cancel, the title and Create, Connect or Save in its `Navbar`, `ListInput`s in inset groups, and `BlockFooter`s | Each footer holds the group's hint, or its error in red (decision 008). Return in a single-line field runs the sheet's action. Enter on a switch or a button does only what that control does. |
| Restart Policy | `ListItem` link opening a single-choice `Popover` menu | The current policy carries a check. |
| Protocol and Kind | small strong `Segmented` | |
| Discard and Remove recipe | `Dialog` with the safe choice first and the action in red | |
| Empty, failed and loading states | `Block` with an `Icon`, a heading, the message and a fill `Button`; Framework7's skeleton text and blocks while a read is on its way | |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols and the Kit's Phosphor fallback. Most names translate directly, for example `cube`, `cube_fill`, `tray`, `square_stack_3d_up`, `doc_text`, `desktopcomputer`, `sidebar_left`, `ellipsis` and the state discs (`play_circle_fill`, `arrow_clockwise_circle_fill`, `pause_circle_fill`, `stop_circle_fill`, `xmark_circle_fill`, `minus_circle_fill`). The nearest glyphs are:
  - `archivebox` for Volumes' `externaldrive`;
  - `flowchart` for Networks' `point.3.connected.trianglepath.dotted`;
  - `circle` (an outlined disc) for Created's `circle.dashed`.

  Framework7 Icons have no hierarchical (two-tone) symbols.
- **Bars.** The bars use Framework7's iOS bar metrics: 44-pixel items in Framework7's glass capsules. The list's and inspector's titles are 22 pixels beside the sidebar and the phone's list title is 34 pixels, set through Framework7's title variables. Content scrolls under the bars behind Framework7's iOS scroll-edge fade, where the prototype's bars are opaque. The phone's large title does not collapse into the bar on scroll.
- **Switch.** Framework7's iOS toggle is 64 by 28 pixels, where the card's is 63 by 28. It is on in the card's tint.
- **Search field.** Framework7's iOS search field is a 44-pixel glass capsule, where the prototype draws a 36-point filled field. Its clear control is Framework7's own and responds to pointer input only. A keyboard user selects the text and deletes it.
- **Rows.** Beside the sidebar the rows keep the card's type (the name at 15, the lines under it at 12) and its selection, a pale wash of the accent, in Framework7's menu-list rows. Framework7's media-list paddings make a row a few pixels taller than the card's, and a long status line wraps under the switch.
- **Sheets.** Framework7's popup fills the phone's screen and is a centred sheet on a tablet or desktop (600 pixels wide for New Container), where the prototype's form sheet sits at the top. The labels keep one column before their values. The recipe editor's Save sits in its bar and Remove recipe at its foot, where the Fleet sheet had a row of buttons at its foot.
- **Questions.** Discard and Remove recipe are Framework7 dialogs. They keep the question's words, Keep editing or Cancel as the safe choice and the action in red. Focus goes back to the control that asked after either choice, unless the action closed its sheet, which then returns focus itself.
- **Menus.** Framework7's translucent popover with its menu-list rows replaces the prototype's pull-down menus.
- **Type and metrics.** Framework7's iOS font stack, list row heights and paddings replace the prototype's measured values where the two differ by a few pixels.
- **Loading.** Framework7's skeleton text and blocks replace the Kit's skeletons. They draw the card's first containers in the boxes the loaded ones take. The container rows and the inspector's header are drawn with the loaded markup and fonts, not Framework7's skeleton font, and with no words: each word is a bar, one for each line it takes, and the phone's state pill is a block. So a placeholder wraps and lands where the loaded row or header will with any platform's font metrics. The skeleton font's glyph widths, and its fallback for the arrow, differ from the system font's, and its monospaced lines showed the sample images as text.

## Layout

The panes keep the card's proportions: dividers at 222 and 574 of 1032, scaled with the window. From 700 to 899 pixels a 320-pixel list sits beside the inspector. Under 700 pixels one pane shows at a time, with Back on the inspector. Under 900 the sidebar is a 280-pixel overlay opened from the list's sidebar button, over a scrim. A phone turned on its side (874 × 402) gets the two-pane layout. Images, Volumes, Networks and Recipes take the room of the list and the inspector. Everything sits on the grouped canvas, with the rows on white islands, as on the card.

## Keyboard and focus

- With its default keyboard setting, Safari leaves links, buttons and checkboxes out of the Tab order unless they set `tabindex`. `src/main.js` gives every link, button and checkbox without one `tabindex="0"`, the switches' Framework7 Toggle inputs included, and a switch with focus draws a ring. A disabled switch stays out of the Tab order because its input is disabled. Framework7 gives a disabled Link `tabindex="-1"` and ignores its click, then removes the attribute when the link is enabled again, so Containers puts it back. Framework7's Button shows `disabled` with a class alone, so Containers also disables the native button.
- Bar items are links with the button role. Rows and places are links. A container row is named by its name, image, state and status line.
- Placeholder rows and views are inert and hidden from assistive technology, and their links leave the Tab order.
- Framework7 hides the toggle's native checkbox. In Containers it lies transparent over the toggle, 44 pixels tall, so a switch keeps its role, its name (Run and the container's name) and Space.
- In a menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to its control. Escape pressed before the menu has taken focus also closes it.
- Escape answers an open question with its safe choice, otherwise cancels the sheet (asking first when something was typed), otherwise closes the sidebar overlay or, on the phone, the inspector.
- While a sheet or a question is open, the window behind it is inert. Focus returns to the control that opened it once the window is live again. A container just created takes focus on the inspector's title once its sheet has gone, and a saved or removed recipe gives focus to New recipe.
- When a breakpoint change hides the focused control, focus moves to the title of the pane that now shows the same place. The Fleet UI Kit did this before. Containers now does it in `containers.svelte.js`. A control in the overlay sidebar counts as hidden as soon as the overlay closes, before its slide away ends.
- When a software keyboard shortens the window, the field being typed in scrolls back into view.

## Transient controls

Menus open and close without a transition. Containers removes a menu's state only once Framework7 reports it closed, using the launcher's pattern. A menu dismissed or replaced while it opens therefore never receives a late transition callback after it is gone. A menu also closes when the window crosses a breakpoint, and one dismissed before Framework7 is ready never opens.

The sheets and the questions use Framework7's transitions unless the person asks for reduced motion. A sheet stays in the page until Framework7 reports it closed, and the window behind stays inert until then, so it cannot be asked for again mid-close. A sheet cancelled before it has finished opening closes at once without a transition. A close that starts before a frame has drawn the opening runs no transition, so no `transitionend` would end it. An open sheet slides away, and if the end of that slide is never reported, Containers finishes the close after one second. A question closes at the start of its transition and gives up its test ID then, so a second Escape goes to the sheet behind it. `rapid_dismissal` in `tests/browser/check_containers.py` runs these cases with motion allowed: More dismissed at each point of its opening and across a breakpoint, New Container and Choose Docker cancelled at each point of their opening and once with no close transition, the Restart Policy menu inside the sheet, the Discard question answered by repeated Escapes, and Remove recipe dismissed at once.

## Tests

The browser checks keep their cases, fixtures and test IDs. Selectors that named Kit internals now name Framework7's or the app's: the search is `.ct-search`, a row's title is `.item-title`, the inspector's busy region is `inspector-body`, its placeholder view picker is `inspector-views-placeholder`, and a switch's state is its checkbox's `checked`. `section-label` and `detail-stack` now sit on the label's text, apart from its glyph. Framework7 Icons are ligatures, so a button with a glyph is checked by its accessible name rather than its text. The recipe editor's Remove recipe is found by its test ID, because the question's own Remove recipe stays in the page while its dialog closes. The head-geometry case now checks the Framework7 bars: the title at the bar's leading edge, the place under the bar and the inspector's title level with the list's.

New cases cover the five review sizes in both appearances and the prototype's 699, 700, 899, 900 and 360 × 420 breakpoints with every control inside the window, state kept across a rotation, a field above a software keyboard, rapid dismissal, the Tab order of enabled and disabled controls, and the notices against the lockfile.

## Verification limits

The browser checks run in Chromium and WebKit, with touch input where the case says so, at the five review sizes and the prototype's breakpoints. The software keyboard is simulated by shortening the window. On Linux, WebKit's keyboard reaches every control, so the Safari Tab-order rule is checked by asserting that every enabled link, button and checkbox sets a `tabindex`. The checks do not cover a physical iPhone or iPad, macOS Safari's own Tab setting, VoiceOver or a real on-screen keyboard. Headless WebKit screenshots do not render Framework7's `backdrop-filter` blur, so its glass bars, popovers and dialogs look see-through in those captures.

## Unshipped historical files

None ship. The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked. The Fleet captures in `requirements/designs/images/containers-fleet-*.png` and the earlier baselines stay unchanged as the record of the Fleet release. Packaging ships only `app/public` and the Luau modules.
