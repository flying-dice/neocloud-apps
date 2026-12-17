---
type: design
---

# Calculator on Framework7

The product owner chose Framework7 Svelte with its iOS theme for every NeoCloud app on 14 December 2026. That choice supersedes the Fleet UI Kit requirement in older decisions ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). Calculator moved in [neocloud-calculator#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-calculator/-/work_items/1). The keypad session, the calculation contract, the keyboard map, the input queue, the test IDs and the [approved card's](images/approved-os27-iphone.png) layout stay. Only the UI layer changed. [Implementation verification](003-neo-implementation.md) records the earlier Fleet UI Kit build.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `framework7-icons` 5.0.5, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly with the lockfile. These are the Apps launcher's versions and lock entries.
- `src/main.js` installs Framework7's lite core with only the Toast module, then `Framework7.use(Framework7Svelte)`, and mounts the app with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`. Page, Block Title, Button and Icon need no module.
- **Bundled locally.** Framework7's core and Toast stylesheets and the Framework7 Icons woff2 are in the build. The font is inlined, because NeoCloud's source storage keeps UTF-8 files. The build's `notices.txt` lists every package copy the bundle carries, from its own package directory, so dom7's nested ssr-window 4.0.2 is listed beside the root ssr-window 5.0.1. `tests/unit/notices.test.js` checks the list against the bundle.
- **Same origin and CSP.** The page sets no CSP and NeoCloud sends none. The bundle has no `eval` and loads nothing remotely. The page still holds its module and stylesheet back until the mount has a trailing slash, so it works at `/apps/calculator`, `/apps/calculator/` and at a revision-qualified URL.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Window | `App` (iOS theme, automatic), `Page` and `PageContent` | The [Phase 2 keypad](phase-2.md) follows system appearance. The Page Content is the column's scroller below the minimum window. |
| Title | `BlockTitle` (large) | 22-pixel semibold label through the block title variables, on the keypad's leading edge. |
| Keys | `Button`, 20 in a 4 × 5 grid | Colours, edge, corners, glyph size and pressed colours are Framework7 button variables on Calculator's `calc-key` classes. |
| Backspace glyph | `Icon` with Framework7 Icons `delete_left` | The button keeps its accessible name, Backspace. |
| Failure notice | Toast module, at the top | It replaces the earlier inline notice. It carries `role="alert"` while it is open. |

The working and the result are Calculator's own text, fitted to the window by `fit()` in `src/calculator.svelte.js` ([decision 003](../decisions/003-fit-results-to-the-window.md)).

## Material differences from the prototype and the card

- **Type.** Framework7's iOS font stack replaces the Kit's system font token. On Apple devices both draw SF Pro. Elsewhere the browser's system UI font draws the glyphs.
- **Backspace glyph.** Framework7 Icons' `delete_left` replaces the SF Symbol `delete.left`.
- **Short landscape.** At 420 pixels tall or less, as on a landscape phone under the launcher bar, the spacing tightens and the working drops to 15 pixels so that the title, both output lines and the fifth key row fit at about 360 pixels. The working and the result use the font's own line height, so no font's glyphs are cut off, and the result's type shrinks to the room that is left.
- **Pressed state.** Framework7 marks the key it is pressing. On a touch screen it waits 80 ms first, because the keypad is inside a scrollable Page Content and a touch could start a scroll. A mouse press marks the key at once. The key and its glyph then darken by 20 %, the prototype's `KeyStyle.pressedDarkening`.
- **Focus ring.** The prototype's two-tone ring, white outside and black inside, drawn inside the key's edge with Framework7's button shadow variable.
- **Failure notice.** Framework7's iOS Toast, at the top of the window, for 3 seconds. It uses the card's digit slate `#303b4d`, opaque, instead of Framework7's translucent glass, so the title never shows through it. It opens and closes without a transition. A newer failure closes and replaces the open notice, so a run of failures leaves one, and no late transition callback can reach a Toast that has already been destroyed.
- **Caption colour.** The working uses `#b2b4b8`, measured from the approved iPhone card. Framework7 has no matching secondary label colour.

## Coverage

The [browser checks](../../tests/browser/README.md) run in touch-enabled Chromium and WebKit, in light and dark device appearances. They cover 402 × 874 and 874 × 402, 834 × 1210, 834 × 1194, 1032 × 1376, 744 × 1133 and 1280 × 900, the prototype's 320 × 480, 852 × 393, 320 × 700 and 700 × 420, and the earlier checks' 360 × 420, 980 × 640 and 1400 × 520. They check key geometry, the shared blue operators (#409cff), the darker pressed fill (#337dcc) and the pending white fill with a blue ring, the title, working, result and keypad order, display scaling and the last row in short landscape windows. At 874 × 402, 852 × 393 and 874 × 360 (about what the launcher bar leaves a landscape phone), they check that no glyph of the working or the result is cut off. They also check touch, mouse and keyboard input, Tab focus and Space, focus kept across resizes, rapid input order and recovery from failures. The rapid-failure check confirms that the notice is dismissed correctly when failures follow in quick succession.

Calculator has no text field, so no software keyboard opens. Story 005's keyboard is a hardware keyboard. Calculator has no page transitions. Its state is kept while the window stays open: the launcher keeps an app's frame when the user returns to the Home Screen.

The merge request for [neocloud-calculator#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-calculator/-/work_items/1) links the responsive screenshots and the Spotlight walkthrough. They are uploaded to GitLab, so this vault's historical PNGs stay unchanged.

## Not verified

- Real iPhone, iPad and Mac hardware: the browser checks emulate their sizes and touch in Chromium and WebKit on Linux. Safe-area insets were not exercised on a device with a notch or a Home indicator.
- VoiceOver and other screen readers: the checks verify roles, names and the live result, not announcements.

## Related

- [Open Calculator](../stories/001-open-calculator.md)
- [Correct an entry](../stories/003-correct-an-entry.md)
- [Calculate with the keyboard](../stories/005-calculate-with-keyboard.md)
- [Recover from a calculation failure](../stories/006-recover-from-a-failure.md)
