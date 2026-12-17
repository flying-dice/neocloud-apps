---
type: design
---

# Terminal on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)). That decision replaces the Fleet UI Kit target in [Terminal in Fleet](003-neocloud-migration.md) ([#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-terminal/-/issues/2)). The Apps launcher is the reference for the stack and its patterns.

The [approved iPhone and iPad card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-03-migration-review/11-terminal.png) still sets the layout, and desktop follows the iPad composition. [The More button](004-more-button.md) and the light chrome in the light appearance ([decision 004](../decisions/004-the-canvas-is-always-dark.md)) stand as the product owner ruled. Only the UI layer changed. The stories, decisions, session API and relay, provider limits, routes, states, test IDs and the loopback fixture are as before. xterm still draws the terminal.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs. `@xterm/xterm` 6.0.0 and `@xterm/addon-fit` 0.11.0 are unchanged.
- `src/main.js` uses Framework7's lite core with only the modules Terminal needs: Dialog for the two confirmations, Popover for More, Popup for the Session sheet and Toast for the notices. The Starting spinner's Preloader needs only its styles. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the shared blue in both appearances, defined in `src/ios.css`.
- **Bundled locally.** Framework7's core CSS and the modules' CSS, xterm's CSS and the Framework7 Icons font (as its woff2 alone, inlined into the stylesheet) ship in the build. Nothing loads from a CDN. The build's `notices.txt` lists every package whose code is in the bundle, with its version and licence. Each module counts for the package directory after its last `node_modules/`, so dom7's own `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 are both listed. `tests/test_framework7_package.py` checks the bundle and the notices against the lockfile.
- **Same origin and CSP.** Terminal never shipped a Content Security Policy of its own, and the NeoCloud host sends none for it. That is unchanged. The slashless-mount loader is unchanged, and the window still requests only its own `./api/` routes and bundle. Framework7 inserts one `<style>` element for its theme colours. The browser checks still refuse any request that leaves the loopback fixture.
- `src/style.css` holds only Terminal's own customisation. It sets Framework7 variables, such as the bar height, glass, list, button, popover, popup and dialog metrics, and it styles product (`tm-`) classes. These are the title, the round buttons, the column, the console canvas, the state bar, the touch keys and the notice's offset. It does not restyle Framework7's component classes on their own. With the launcher's checkout beside this repository, `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-terminal` checks the stack.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Window | `Page` with a `Navbar` | The large title Terminal stands at the bar's leading edge, level with the round buttons, as on the card. |
| Session, New Session, More | `Link`s with Framework7 Icons in the bar's trailing group | Each is its own 44 pt glass circle, 8 pt apart. New Session is disabled while a shell starts. |
| Terminal | xterm in a product canvas (`tm-screen`) | The near-black island in a hairline rim takes the rest of the column. Latest is a round filled `Button` at its trailing foot. |
| State bar | `Preloader`, the sentence and a `Button` (Try Again, New Session) | Hidden while the shell runs (decision 006). |
| Touch keys | seven tonal `Button`s in a row | Ctrl fills with the tint while held. |
| More | `Popover` with a menu `List` of Copy, Paste and New Session… | Each choice has its glyph at the trailing edge. A choice that can do nothing is disabled. |
| Session sheet | `Popup` with a `Navbar` (centred Session, Done), a `BlockTitle`, an inset strong `List` of the values and a `BlockFooter` | On the grouped ground, up to 540 wide from 630. |
| Start a new session? and Paste N lines? | `Dialog` | Cancel comes first and has focus. New Session is red. |
| Notices | `Toast` at the bottom, above the touch keys | A live region says the same words once. |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols. These are `info`, `plus` and `ellipsis` in the bar; `arrow_up`, `arrow_down`, `arrow_left` and `arrow_right` on the keys and Latest; and `doc_on_doc`, `doc_on_clipboard` and `plus` in More. The Phosphor arrows the Kit build registered are gone.
- **Type.** Framework7's iOS font stack replaces the Kit's Geist. The canvas uses the system monospaced face (`ui-monospace`, SF Mono on Apple devices), as the prototype does, instead of the Kit's bundled JetBrains Mono. The card's sizes and row pitch are kept: 13 pt type 23.5 apart on the phone, and 17 pt type 29 apart from 700. The large title is 34 pt bold. Below 350 it becomes the prototype's 17 pt inline title.
- **Bars.** The card's bar on the phone is 48 pt. Framework7's iOS bar keeps its items 44 pt tall with 8 pt above and below, so it is 60, and the canvas starts right under it. From 700 the bar is 74, with the title and buttons centred about 40 down, so the canvas's top edge is at the card's 74. The web viewport has no OS status bar, so content starts at the top of the window.
- **Colours.** These follow the card. The dark appearance uses navy #141a26, #313847 glass with white glyphs and #262b36 keys. The canvas is #0c1119 in a #1e2531 rim in both appearances. The sixteen terminal colours, the mint cursor and the selection are the ones the Kit build drew, now written out in `src/session.js`. The light appearance keeps Framework7's grouped grey chrome with tinted glyphs.
- **Menu.** More is Framework7's popover, 250 pt wide, opening without a transition as the prototype's pull-down does. It has Framework7's glass look and row metrics.
- **Session sheet.** Framework7's popup fills the phone's screen. From 630 it is a centred sheet 540 pt wide on the grouped ground, as the prototype's form sheet is. It scrolls when the window is shorter than its content.
- **Alerts.** The two confirmations are Framework7's iOS dialog at the prototype's 270 pt. Its buttons are Framework7's capsules: the strong choice is filled (Cancel in Start a new session?, Paste in Paste N lines?), and New Session is red. The prototype drew plain text buttons with the same emphasis.
- **Notices.** "Copied" and the input notices are Framework7's toast, for 6.5 seconds, above the touch keys.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link and button without one `tabindex="0"`. It does so again whenever Framework7 removes a re-enabled link's `tabindex`. A disabled bar link (New Session while starting) has `aria-disabled` and `tabindex="-1"`, so Tab passes over it. A disabled menu choice is `aria-disabled`, and the arrow keys pass over it.
- The Tab order is Session, New Session and More, then the terminal (when a shell runs), the state bar's action and the touch keys. Tab and Esc inside the terminal belong to the shell. F6 moves between the terminal and Session, as before. Space and Enter press a bar item.
- Framework7 removes the outline from links and buttons. Terminal draws a 2 px tint ring inside every focused link and button.
- While the Session sheet or a confirmation is open, the window behind it is inert. Opening the sheet focuses Done once it has opened. A confirmation focuses Cancel. Escape closes the front-most control: the confirmation (keeping the shell), then the sheet. More's menu focuses its first available choice. Escape, Tab or a click outside closes it and returns focus to More. A choice moves focus to the terminal or to the confirmation it asks.
- Once nothing is in front of the terminal, focus returns to it while a shell runs, otherwise to the control that opened the sheet or the state bar's action.
- When the 700 breakpoint hides a focused touch key, focus moves to the terminal, or to Session when no shell runs. The Fleet UI Kit did this before. Terminal now does it in `terminal.svelte.js`.

## Transient controls

The Session sheet's popup and More's popover each carry a key. Each is unmounted only when Framework7 reports it closed. Session asked for while its sheet slides away opens a fresh one, and More asked for while its menu closes waits for it. A sheet dismissed before it has finished opening closes at once without a transition. A close that starts before a frame has drawn the opening runs no transition, so no `transitionend` would end it. An open sheet slides away, and if the end of that slide is never reported, Terminal finishes the close after one second. A confirmation is closed at once, without its transition, when another one, the sheet or the menu replaces it. Its handlers act only for the confirmation that is still current, and a replaced one drops its test IDs as it fades. Reduced motion turns the transitions off. `rapid_dismissal` in the browser checks taps More three times without waiting, dismisses and reopens Session twice before its transitions end, and replaces the menu with a confirmation that is dismissed and asked again. Then it checks that nothing is left open, no page error occurred, focus is back in the terminal, and the shell saw only the next key. `sheet_cancelled_as_it_opens` dismisses the sheet three times at each point of its opening (in the same task as Session, before a frame, on the first frame and while it slides in), each time also asking for it again with Command-I at once. It also closes an open sheet whose slide away reports no end.

## Software keyboard

The window ends where the visual viewport does (`followKeyboard` in `terminal.svelte.js`), so the prompt and the touch keys stay above a software keyboard and the grid refits. A pinch zoom changes nothing. The browser checks approximate the keyboard with a shorter viewport.

## Unshipped historical files

The Fleet UI Kit dependency, its `prebuild` and `predev` hooks, `src/uikit.js`, the `ui-*` elements and Kit classes, the Kit's CSS hooks, the Phosphor glyphs and the Kit's fonts and notices are gone. `app/public` is the Vite build and is not tracked.

The four `designs/images/terminal-fleet-*.png` captures in [Terminal in Fleet](003-neocloud-migration.md) record the Fleet UI Kit build. They are not shipped and are kept unchanged. The Framework7 evidence for this change is attached to [#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-terminal/-/issues/2) and its merge request.

## Verification limits

The browser checks run in emulated viewports in headless Chromium and WebKit, not on a physical iPhone or iPad. Touch is emulated, and the software keyboard is approximated by a shorter viewport. Real iOS keyboard behaviour, the key bar above it, touch latency, VoiceOver, true safe-area insets and macOS Safari's own Tab handling are untested. The Linux WebKit build stands in for Safari. The session sheet's shell and folder are proved against the fixture provider's authorized scope (`CARD_SCOPE`), because the qualified provider reports none.
