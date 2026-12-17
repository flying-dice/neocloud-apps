# Projects on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)). That decision replaces the Fleet UI Kit target ([#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-projects/-/issues/3)). The Apps launcher ([neocloud-apps!8](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/8)) is the reference for the stack and its patterns.

The [approved iPad and iPhone cards](../approval/index.md) and the [SwiftUI prototype](002-projects-window.md) still set the layout. Only the UI layer changed. The stories, decisions, API, polling, conflict handling, test IDs and fixture API stay as they were.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Projects needs: Dialog, Input, Popover, Popup and Toast, plus the Chip and Skeleton styles. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the prototype's tint (#4640ab, #b0a9ff in the dark) as its primary colour.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package whose code is in the bundle, with its version and licence. Each module counts for the package directory after its last `node_modules/`, so dom7's own `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 are both listed. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Projects' own customisation. It sets Framework7 variables, such as the list, chip and segmented metrics and the dark tint, and it styles product (`pj-`) classes: the pane grid, the board, lanes, cards, tiles and the page reader. It does not restyle Framework7's component classes. The launcher's stack check confirms this, along with the exact pins, no Fleet UI Kit left, `Framework7.use(Framework7Svelte)`, an iOS-theme App and no patched or copied Framework7. With a neocloud-apps checkout beside this repository, `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-projects` passes.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in the project list and the project pane | Bar items are `Link`s with Framework7 Icons; titles are the panes' headings. From 900 the project pane has no bar, as on the iPad card. Below 900 its bar has a right slot only while a project is open: Framework7 draws an empty slot as a blank glass button. |
| Project list | menu `List`; one `ListItem` link per project | The project's glyph in its colour as the media, the open count as the after text, the current project selected. |
| Project heading | fill round large `Button` for Add Issue or New Page | The tile and the counts are product markup. |
| View selector | strong round `Segmented` with three `Button`s as tabs | One Tab stop; the arrow keys, Home and End select (`segments.js`). |
| Board cards | a `List` per lane, one `ListItem` link per card | The key as the header, the title, and the priority and type as Framework7 `Chip`s in the footer. |
| Issues and Pages | media `List` of `ListItem` links | Pages are indented by depth. |
| Empty and failed states | `Block` with an `Icon`, a heading, the message and a fill `Button` | The button is sized to its label, 50 px tall with a 12 px radius, as the prototype's filled button is. |
| Loading | Framework7 skeleton text and blocks in the places of the rows, heading, selector and lanes | |
| Issue, project and page forms; the page reader | one `Popup` with a `Navbar`, inset `List`s of `ListInput`s, and strong `Segmented` pickers as radio groups | |
| Card, project and page actions; unsaved changes | `Popover` with a menu `List` | Items are `menuitem`s. |
| Delete confirmations | `Dialog` with Cancel and Delete | |
| Announcements and Undo | `Toast` with an Undo button | The toast only shows the result. Its text is announced by one visually hidden status region that stays in the page (`App.svelte`), because many screen readers skip a live region that arrives already filled. |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols. The nearest glyphs are `sidebar_left`, `plus`, `chevron_left`, `ellipsis_circle` and `exclamationmark_triangle` for the bars and states; `square_grid_2x2`, `square_stack_3d_up` and `person_crop_square` for projects (the heading's tile uses `square_grid_2x2_fill`); `clock` and `checkmark_circle` for In Progress and Done; `arrow_up`, `minus` and `arrow_down` for the priorities; `checkmark_square`, `ant` and `bookmark` for the types; and `doc_text` for pages. Framework7 Icons has no dashed circle, so To Do's mark is a dashed ring drawn in CSS. It has no hierarchical (two-tone) symbols either.
- **Bars.** The bars use Framework7's iOS bar metrics. On the phone the toolbar's items sit in Framework7's glass capsules, as on the iPhone card. From 700 px they are drawn plain and tinted.
- **Menus and alerts.** The card's, project's and page's actions and the unsaved-changes choice open as Framework7's popover menu next to their control, with no Cancel row: a tap outside, Escape or Tab dismisses it. Framework7's iOS dialog draws the delete confirmation.
- **Sheet.** The forms and the page reader use Framework7's popup. It fills the phone's screen. From 630 px it is a centred sheet, 540 px wide for forms and 760 px for pages, as the prototype's form and page sheets are. A tap outside does not dismiss it, so a draft is never lost by accident. Cancel and Escape ask first when there are unsaved changes.
- **Type and metrics.** Framework7's iOS font stack and list paddings replace the prototype's measured values where the two differ by a few pixels. The view selector keeps the card's 32 px capsule, and the cards keep its 12 px spacing, 10 px radius and two-line titles. Card titles are medium weight, so at 1032 px "Review first-run accessibility" fits on one line, as on the card.
- **Announcements.** Framework7's toast shows "Moved to …" with Undo at the bottom of the window.
- **Status bar.** The web viewport has no OS status bar, so content starts at the top of the window.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link and button without one `tabindex="0"`.
- Bar items and rows are links with the button role, so Space presses them as well as Enter.
- Framework7 removes the outline from links and buttons. Projects draws a 2 px accent ring inside every focused link and button (`:focus-visible`), so a card's rounded clip cannot cut it off.
- The delete alert's Cancel and Delete and the toast's Undo are Framework7's native buttons: Enter and Space press them, and focus starts on Cancel.
- Save in the sheet's bar is a link, so each form also has a visually hidden default submit button. Enter in a field submits the form only while Save is available.
- A card's and a project's menu opens with a secondary click, the menu key, Shift+F10 or a touch held for 500 ms (`contextmenu.js`). In a menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to the control that opened it.
- Closing the sheet returns focus to the card, row or button that opened it.
- When a breakpoint change removes or hides the focused control, focus moves to the control that now shows the same place: the project list's heading from 900, its toggle below. The Fleet UI Kit did this before. Projects now does it in `projects.svelte.js`.

## Transient controls

A menu opens and closes without a transition. Projects removes the menu's state only once Framework7 reports the menu closed. A menu asked for while another is open waits for that one to close, and a breakpoint change closes it. Framework7 keeps a popover's outside-click handler until the popover closes, so a menu dismissed or replaced while it opens leaves nothing behind.

The sheet carries a key. It closes once neither a form nor a page is shown, and it is unmounted only when Framework7 reports it closed. A form asked for while the sheet closes opens it afresh. The delete confirmation checks whether it has closed before it acts. Reduced motion turns the transitions off. `test_rapid_dismissal_of_transient_controls` checks rapid dismissal with transitions on.

## Unshipped historical files

The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked.

The screenshots in `designs/images/projects-fleet-*.png` and `approval/actual/` record earlier builds. They are not shipped and are kept unchanged. The Framework7 evidence for this change is attached to [#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-projects/-/issues/3) and its merge request.
