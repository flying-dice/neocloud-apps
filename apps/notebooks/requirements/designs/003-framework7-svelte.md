# Notebooks on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/c5d9f223de3b5cd17d4798907c8bdef0f9995665/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That decision replaces the Fleet UI Kit target ([#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-notebooks/-/issues/3)). The Apps launcher is the reference for the stack and its patterns.

The [approved iPad and iPhone cards](../approval/index.md) and the [SwiftUI prototype](002-notebooks-window.md) still set the layout. Only the UI layer changed. The stories, decisions, Markdown pipeline, API, autosave and conflict handling, test IDs and fixture API stay as they were.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Notebooks needs: Checkbox, Dialog, Input, Popover, Popup, Searchbar and Toast. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the prototype's tint as its primary colour.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package in the bundle with its licence. Same-origin requests and the slashless mount are unchanged. No CSP is set, and the bundle loads nothing remotely.
- `src/style.css` holds only Notebooks' own customisation. It sets Framework7 variables such as the pane surfaces, bar title size, list metrics, menu selection and the dark tint. It also styles product (`nb-`) classes: the pane grid, note tiles, reading page, editor and graph. It does not restyle Framework7's component classes. The launcher's stack check confirms this, along with the launcher's exact package pins, no Fleet UI Kit left, `Framework7.use(Framework7Svelte)`, an iOS-theme App and no patched or copied Framework7. It needs a neocloud-apps checkout beside this repository: `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-notebooks` passes.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in each of the three panes | Bar items are `Link`s with Framework7 Icons; titles are the panes' headings. |
| Library | inset `List` for the notebook picker; `List` (menu list from 700) for the filters and tags; `BlockTitle` headings | The phone keeps the prototype's large title. |
| Notes list | inline `Searchbar`; media `List` (menu list from 700) | Each row is a `ListItem` link with the tile as its media, the preview as its text and the time and tags as its footer. |
| Read and Write | strong `Segmented` with two `Button`s as tabs | |
| Tags | small round tonal `Button`s | |
| Related note, Linked from | one inset strong `List` per linked note | The titles are tinted through the list's title colour variable. |
| Notices | strong inset `Block` with `Button`s | Used for a conflict, a deleted note or a failed save. |
| Empty states | `Block` with an `Icon`, a heading, the message and a fill `Button` | |
| Tasks | Framework7 `checkbox` | The native box keeps the role, name and keyboard. |
| Menus | `Popover` with a menu `List` | Used for the notebook picker and each More menu. The items are `menuitem`s, and the notebooks are `menuitemradio`s. |
| Name and delete prompts | `Dialog` with Cancel and the action | The prototype's alerts, used for New Notebook, Rename, Delete Note and Delete Notebook. A server error stays in the alert. |
| Go to Note | `Popup` with a `Navbar`, `Searchbar` and `List` | |
| Messages | `Toast`, announced as a status | |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols and the Kit's Phosphor fallbacks. The nearest glyphs are:
  - `doc_text` for All Notes;
  - `calendar` for Today’s Note and dated notes;
  - `bookmark` for Bookmarked;
  - `flowchart` for Graph, replacing `point.3.connected.trianglepath.dotted`;
  - `number` for tags;
  - `book_fill` for the notebook.
  
  The note tiles are tinted glyphs over a pale fill of the same tone: `creditcard` for #launch, `text_quote` for #research, `square_stack_3d_up_fill` for #design, and `doc_text_fill` or `doc_richtext` for other tags. Framework7 Icons have no hierarchical (two-tone) symbols.
- **Bars.** The bars use Framework7's iOS bar metrics: 76 px tall with 44 px items. On the phone, the back button and the reader's Bookmark and More sit in Framework7's glass capsules, as on the iPhone card. From 700 px the bars draw their items plain and tinted, without the capsule, as on the iPad card. From 900 px the bar titles scale with the window, up to 20 px at 1032 px, so that “Notebooks” and “All Notes” fit their proportional panes. Between 700 and 899 px the list pane is too narrow for a bar title beside the Library toggle, New Note and More, so the list shows its title as a large title below the bar, as the phone does.
- **Alerts and menus.** Framework7's iOS dialog draws its buttons as rounded buttons, where the prototype's alert has a row of text buttons. The menus use Framework7's translucent popover with its menu-list rows.
- **Type and metrics.** Framework7's iOS font stack, list row heights and paddings replace the prototype's measured values where the two differ by a few pixels. The reading text keeps the card's 17/25 px size and leading, and the note title keeps the Large Title size.
- **Selection.** From 700 px the selected filter and note use Framework7's menu-list selection: a pale wash of the accent behind the row.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link and button without one `tabindex="0"`, including links in rendered Markdown.
- Bar items are links with the button role, so Space presses them.
- In a menu, the arrow keys, Home and End move between the choices, and Enter or Space chooses. Escape or Tab closes the menu and returns focus to the control that opened it.
- Escape cancels an alert or Go to Note, and Ctrl or ⌘ O opens Go to Note.
- When a breakpoint change removes or hides the focused control, focus moves to the title of the pane that now shows the same place. The Fleet UI Kit did this before. Notebooks now does it in `workspace.svelte.js`.

## Transient controls

A menu opens and closes without a transition. Notebooks removes the menu's state only once Framework7 reports the menu closed, using the launcher's pattern. A menu dismissed or replaced while it opens therefore never receives a late callback after it is gone.

Each alert and Go to Note carries a key and checks whether it has closed before it acts. Reduced motion turns their transitions off.

A menu closes when the window crosses a breakpoint, because its choices change. `test_transient_controls_survive_rapid_dismissal` checks rapid dismissal with transitions on.

## Unshipped historical files

None. The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS and Phosphor glyphs are gone. `app/public` is the Vite build and is not tracked.
