# Notes on Framework7 Svelte

The browser implements the approved Notes layout with the same warm selection on folders and notes, grouped note cards, persistent search, and a separate plain-text editor. From 900 px, folders, list and detail share the viewport. From 700 to 899 px the list and detail stay visible, and the folders open as a drawer over them. Below 700 px the list and detail are separate screens, and the folders drawer opens from the list.

The app follows the [portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/c5d9f223de3b5cd17d4798907c8bdef0f9995665/design/2026-12-12-portfolio-decisions.md) and uses the launcher's stack: `framework7` and `framework7-svelte` 9.4.0, Svelte 5.59.2, Vite 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly with the same lock entries. `src/main.js` installs Framework7's lite core with only the modules Notes uses: Panel, Searchbar, Popover, Popup, Dialog, Toast and Input. It then installs `Framework7.use(Framework7Svelte)` and mounts `App.svelte` with Svelte 5's `mount`. The App has the iOS theme, follows the system appearance, and uses the card's tint as its primary colour.

Notes supplies its data, editor and layout. Framework7 supplies the controls and icons:

| Part of the window | Framework7 |
| --- | --- |
| Folders, docked from 900 px and a drawer below | Panel created with `f7.panel.create` (cover, `visibleBreakpoint` 900; see [Framework7 gaps](#framework7-gaps-handled-in-notes)) with its backdrop; View, Page, Navbar, Toolbar, BlockTitle, menu List |
| Notes list and note | Views with a View for each column; Navbar, Searchbar (inline), media List (strong, inset), Toolbar, Block, Button |
| Note actions, row actions and Move to folder | Popover with a menu List |
| New Folder | Popup with a ListInput |
| Delete Folder and Delete Forever | Dialog |
| Undo and other feedback | Toast, and a visually hidden status region for screen readers |
| Loading | Skeleton text (Framework7's skeleton stylesheet) |
| Icons | Framework7 Icons 5.0.5 (the woff2, inlined into the stylesheet) |

`src/style.css` holds only what the card customises. It sets Framework7's theme variables and styles Notes' own classes (`notes-*`), and never restyles a Framework7 component class. The release ships no Fleet UI Kit code, elements, styles or assets. `notices.txt` names every package whose code the bundle carries, with its licence text. Each package is read from its own directory, so dom7's nested `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 appear separately.

See the [approved iPad baseline](images/approved-os27-ipad.png), the [approved iPhone baseline](images/approved-os27-iphone.png) and [browser acceptance checks](../../tests/features/browse-notes.feature).

## Running app

| Window | Light | Dark |
| --- | --- | --- |
| iPad, 1032 × 1376 | [Folders, notes and editor](https://gitlab.beluga-sirius.ts.net/-/project/95/uploads/07c2a349c39d12e8e1d868cdace72783/notes-framework7-ipad-light.png) | [Folders, notes and editor](https://gitlab.beluga-sirius.ts.net/-/project/95/uploads/e41b6b2862e8c2e7ead6ff2121bf6fed/notes-framework7-ipad-dark.png) |
| iPhone, 402 × 874 | [Notes list](https://gitlab.beluga-sirius.ts.net/-/project/95/uploads/60afd64640c763ff3252746bbce0eee4/notes-framework7-iphone-light.png) | [Notes list](https://gitlab.beluga-sirius.ts.net/-/project/95/uploads/c9c18d4adc450aea7d9dd97aa3a631af/notes-framework7-iphone-dark.png) |

These are captures from the browser suite's fixture in Chromium, with the card's sample notes. They are GitLab uploads, not tracked files. The tracked `images/notes-fleet-*.png` captures are historical: they show the earlier Fleet UI Kit app at 1032 × 1352 and 402 × 815. The [browser suite](../../tests/browser/README.md) also covers the review sizes 874 × 402, 834 × 1210 and 1280 × 900 in light and dark, plus 360 × 420 and the 699/700 and 899/900 breakpoints. It checks touch and keyboard navigation, focus across breakpoints, scrolling above the toolbars, state kept while rotating, rapid dismissal of menus, the form and the alerts, and a stand-in for the software keyboard.

## Conformance with the approved card, 14 December 2026

Checked against the [approved Notes card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/c5d9f223de3b5cd17d4798907c8bdef0f9995665/design/2026-12-03-migration-review/02-notes.png) and its 2× iPad copy [approved-os27-ipad.png](images/approved-os27-ipad.png). Desktop follows the iPad composition.

| Area | Card | Now |
| --- | --- | --- |
| Columns at 1032 | Dividers at 225 and 545, scaling with the window | Same: the Panel's width variable and the list column scale with the window; 320 for the list from 700 to 899 |
| Section headings (Library, My Folders, date groups) | 17 pt regular, system secondary label | Block titles through their variables: 17 px, 400, `rgb(60 60 67 / 60%)`, dark `rgb(235 235 245 / 60%)` |
| Row preview, time, folder and sidebar counts | Half black | `rgb(0 0 0 / 50%)`, white at 50% in dark |
| Selected folder and note | Regular weight on the yellow wash | Menu list selection and the open row in `rgb(238 161 11 / 18%)`, 24% in dark, regular weight |
| Islands | 24 pt corners on white | Framework7's iOS inset list: 24 px corners on white, `#1c1c1e` in dark |
| Tint | `#764800`, `#ffcb71` in dark | The App's primary; Framework7 keeps one primary in both appearances, so `src/style.css` sets the dark one |
| Pin on a pinned row | Upright `pin.fill` in the accent | Framework7 Icons' `pin_fill` in the accent |
| Note More button | Dots in the accent on a glass circle | `ellipsis` on Framework7's glass bar button |
| Loading | Not drawn | Skeleton rows in the folders and list, with no empty state, count or New Note until the notes arrive |

### Material differences

These come from Framework7's own iOS metrics and controls. They are not restyled.

- **Folder rows.** A menu list puts 4 px above and below each row, so the folders are 52 pt tall on a 60 pt pitch, against the card's 52. The menu list draws no separators between folders.
- **Bars.** The bars are Framework7's iOS glass, fading into the page. The card's titles sit on the plain canvas. The list's count is plain secondary text in the toolbar, not a glass capsule.
- **Search field.** Framework7's inline Searchbar, with its glass field and magnifier.
- **Glyphs.** Framework7 Icons follow SF Symbols' names and shapes, at slightly different widths (`tray`, `folder`).
- **Menus.** The note's actions and Move to folder open as Popovers next to the button or row, with no open or close animation. This follows the launcher's decision: a transition callback that runs late cannot reach a menu that has already closed. Escape, the arrow keys, Home, End, Enter and Space work in the menus.
- **New Folder.** A Popup: a centred sheet on iPad and the full window on a phone, with Cancel and Add in its bar.
- **Alerts.** A Framework7 Dialog. Its buttons are given the button role and keyboard focus, and Escape cancels.
- **Pane changes below 700 px.** Opening a note and going back switch screens immediately, as before, without a push animation.
- **Status bar.** The card includes the device status bar. In the browser the window starts at the safe area, so every pane sits about 22 pt higher than on the card.

### Framework7 gaps handled in Notes

- framework7-svelte 9.4.0's Panel marks itself docked when the breakpoint changes in either direction, so after the window narrows below 900 px the drawer stays on screen. `Folders.svelte` creates the Panel with `f7.panel.create` on its own element, and Framework7 alone owns its classes.
- framework7-svelte's View passes none of its other props to its element. Each column wraps its View in a `section` that carries the pane's name, test ID and `inert`.
- A list's chevron is a glyph drawn as generated content, and browsers read its name into the row's accessible name ("chevron_right Pin note"). The chevron variables give it empty alternative text.
- An iOS bar centres its title by measuring its sides only on resize and page changes. Each pane measures again when its title or bar buttons change.
- The inline Searchbar covers the page with a backdrop while it is focused. Notes turns the backdrop off so the list stays tappable while searching.

## Verification limits

The browser suite runs in Chromium and WebKit, the same engines as CI, with touch emulation and a desktop keyboard. No physical iPhone or iPad was used. A desktop browser cannot raise the software keyboard. The suite shrinks the window by a keyboard's height while a note is being typed, and checks that the line being typed stays focused, kept and readable: below the translucent bar, above the window's foot and inside the field, including in the middle and at the end of a long note. `src/caret.js` places the caret's line when the `visualViewport` resizes, as the caret moves and as the person types. This is not verified on a device.
