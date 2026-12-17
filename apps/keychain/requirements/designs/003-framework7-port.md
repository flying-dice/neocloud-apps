---
type: design
---

# Keychain on Svelte and Framework7

On 14 December 2026 the product owner chose Framework7 Svelte with its iOS theme for every NeoCloud app ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That choice supersedes the Fleet UI Kit requirement in older decisions. This note records how Keychain moved ([#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-keychain/-/work_items/3)). The Svelte app, its state, data contracts, routes, stories and test IDs stay. Only the UI layer changes.

The baseline is the [approved card](approved.md): the iPhone and iPad pictures, with the desktop following the iPad composition. The [prototype](../prototype/Keychain.swift) covers the states the card does not draw.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly in `package.json` with the lockfile, as in the Apps launcher. `framework7-icons` 5.0.5 supplies the glyphs. `uikit-lit`, its build hooks and the TypeScript it needed are gone.
- `src/main.js` installs Framework7's lite core with only the modules Keychain uses: Searchbar, Popup, Actions, Dialog, Popover, Input, Preloader and Skeleton. It then calls `Framework7.use(Framework7Svelte)` and mounts the app with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the card's accent as its primary colour.
- Everything is bundled locally. The Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package the bundle carries, with its licence. Each copy counts by its own package directory, so dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1 (`tests/unit/notices.test.js`).
- **Same origin and CSP.** The page keeps its content security policy: `default-src 'self'`, scripts from the bundle plus the hashed inline scripts, and no `eval`. Framework7 inserts one `<style>` element for its theme colours, which `style-src 'self' 'unsafe-inline'` already allows. Requests stay under `/apps/keychain/`.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page` with `Navbar` | Library, items and item are three pages side by side (decision 006). Panes are 196 and 321 of the card's 1032, scaling with the window. The Library slides over the list from 700 to 899 and covers it below 700. |
| Titles | `Navbar` large title | Keychain, All Items or the account as an `h2` or `h1`. Keychain starts Framework7's large-title collapse for each pane (`initNavbarOnScroll`), because no router sets it up. |
| Toolbar buttons | `Link` with `Icon` | Framework7's iOS glass buttons: Library (`sidebar_left`), Add (`plus`), More (`ellipsis`) and the named ways back. |
| Library and item rows | `List` (menu list) with `ListItem` links | The selected row takes the accent's wash with rounded corners, as on the card. Below 700 item rows show Framework7's chevron. |
| Search | `Searchbar`, inline, custom search | An opaque fill with 12-pixel corners, without the iOS glass edge. Framework7's clear control is a pointer-only span, so a `Button` with `xmark_circle_fill` takes its place. |
| Credential | `List` strong inset with `ListItem`s | Account, Password and Show or Hide as a tonal round `Button`. |
| Delete Item | `Button` round, large, tonal, red | As wide as its words, as on the card. |
| New Item | `Popup` with `Page`, `Navbar`, `List` and `ListInput`s | Cancel, New Item and Add in its bar, the three fields on one island and the refusal or adopt note in a `BlockFooter`. |
| Discard this item? | `Actions` below 700, `Popover` on Cancel from 700 | As in the prototype: an action sheet on a phone, a popover on Cancel on a tablet. |
| Delete alert | `Dialog` | Framework7 opens and closes Keychain's own alert markup (Dialog's `el`), so the service and account stay text rather than HTML. |
| More | `Popover` with a menu list | Copy Account and Delete Item. |
| Waiting | `Preloader`, Framework7 skeleton text | While the keychain answers, and while the list loads. |

Keychain's CSS sets Framework7's theme variables on its own `kc-*` classes and draws only what the prototype customises: pane widths and surfaces, the key tile, type sizes and the empty states. The launcher's `check-fleet-reuse.mjs` passes for Keychain.

### Material differences from the prototype

- **The key.** Framework7 Icons has no key, so Keychain draws the card's key itself, upright beside All Items and horizontal in the tiles. Other glyphs are Framework7 Icons.
- **Row dividers.** A Framework7 menu list draws its selection as the card does but draws no hairlines between rows. The card's item list has them.
- **Field labels.** Framework7 9 has no inline labels. Each New Item field's label sits above its input, not in the prototype's 96-point column.
- **Popover choices.** On a tablet the discard popover also lists Keep Editing, for keyboard and touch. The prototype's popover leaves it to Escape or a tap outside.
- **Alert buttons.** The delete alert uses Framework7's iOS capsule buttons rather than the prototype's side-by-side text buttons.
- **Type.** Framework7's iOS font stack replaces the system font, with the card's sizes: 34-point large titles, 17-point rows and 15-point secondary text.
- **Dark accent.** Framework7 derives a dark primary colour. Keychain sets the card's dark accent, `#b8aefc`.

## Keyboard and focus

Safari and macOS WebKit leave links and buttons out of the Tab order unless they set `tabindex`. Every control sets it: the toolbar links, list rows, Search's Clear, the sheet's buttons and every choice in a menu, the discard question and the alert. A disabled `Link` (Add before Service and Account) gets `tabindex="-1"` and `aria-disabled`. The loading skeletons are `aria-hidden` and inert, and the closed Library is inert while it slides away. Links that act as buttons answer Space as well as Enter.

While a modal is up, the workspace is inert. Each modal focuses its first control once Framework7 has opened it: the Service field, Discard Changes, Cancel or Copy Account. Closing a modal returns focus to the control that opened it.

Modals stay mounted, so no late transition callback can reach a destroyed component. The app's state opens and closes them through one helper, `showModal` in `src/controls.js`, so rapid opening and dismissal always settle:

- Framework7 finishes opening or closing on the modal's `transitionend`, which an interrupted transition may never send. A change that arrives while a modal is still moving completes without animation.
- Framework7's iOS Popover removes `modal-in` as it opens and adds it back a frame later, even if it has closed since. Closed within that frame, it would have stayed up. Closed and reopened within it, it would have stayed invisible. The helper follows the instance's `opened` state and corrects the class around that frame.
- A close that the app's state makes is not the person's answer. Crossing 700 while "Discard this item?" is up swaps the action sheet and the popover and keeps the question. Only a backdrop tap, Escape or Keep Editing counts as keeping on editing.

Escape answers the topmost surface: the delete alert, the discard question, the sheet, the More menu, then the Library (`answerEscape` in `src/keychain.svelte.js`).

## The retired Fleet captures

The Fleet UI Kit captures in `images/` (`keychain-fleet-ipad-*.png` and `keychain-fleet-iphone-*.png`) stay unchanged at their Git paths as history. Barricade reviews binary diffs poorly, so they are neither moved nor deleted. Packaging never ships them. New evidence for this change is uploaded to the merge request, not committed.
