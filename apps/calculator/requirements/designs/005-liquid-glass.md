---
type: design
status: "PROPOSAL"
---

# Calculator with a Liquid Glass keypad panel (design study, issue #2)

A proposal only. Nothing here is approved, and a design merge does not approve production work. The [approved iPhone](images/approved-os27-iphone.png) and [iPad](images/approved-os27-ipad.png) cards, the [Phase 2 brief](phase-2.md) and the [Framework7 implementation](004-framework7-implementation.md) remain the baseline. Evidence, including what was and was not run, is in [007-liquid-glass-evidence.md](007-liquid-glass-evidence.md); this document makes no test claims. Task prompts are in the [brief](006-liquid-glass-brief.md). Product-owner decisions belong in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580).

Prototype: [`prototype/CalculatorGlass.swift`](../prototype/CalculatorGlass.swift), a single-file SwiftUI app for iOS and iPadOS 27, with `CalculatorGlass.Info.plist` and `CalculatorGlass.sh`.

## Reference, shipping and proposal

| | Approved card | Shipping (Framework7) | Proposal |
| --- | --- | --- | --- |
| Surface | Slate `#1e2430` | White / black | White / black, opaque |
| Keypad | Keys on the page | Keys on the page | One Liquid Glass panel holding flat keys |
| Digit, function keys | Slate tints with a light edge | `#f2f2f7` / `#d1d1d6`, dark `#1c1c1e` / `#3a3a3c` | As shipping |
| Operators | **Orange** | **Shared blue** `#0066cc`, dark `#409cff` | As shipping (blue) |
| Pending operator | Not shown | White face, `#0066cc` glyph, 3 pt blue ring | As shipping |
| Key shape | Rounded square | Circular | Circles in portrait, capsules in short windows, each in a full rectangular target |
| Keypad width | Phone width; iPad centred | At most about 450 pt | At most 520 pt (proposed) |
| Padding, gaps | — | 22 pt, gaps 11 pt (8 and 6 pt in short windows) | 20 pt, gaps 12 pt; 12 and 8 pt in short windows; panel inset 8 or 5 pt |
| Short landscape | — | Tightened vertical stack | Display leading, keypad trailing |
| Working after `=` | `144 ÷ 12 + 3` | Same, no `=` | Same |
| Bottom row | `0 . ⌫ =` | Same | Same |

From the card the proposal keeps the hierarchy (title, working, result, keypad) and the key positions. From shipping it keeps the colours, which differ from the card: blue operators instead of orange, as [Shared iOS controls](../index.md#shared-ios-controls) requires. Alignment stays right-aligned output above a centred keypad in portrait; in short landscape it changes (see below).

## What stays

- The display: opaque, on the plain page, working above result, both right-aligned. No glass, blur or material behind numbers ([Phase 2](phase-2.md)).
- Shipping colour tokens, inks, pressed fills, pending and focus treatments, and the correction keys (AC, ±, %, ⌫) in the function grey.
- Key positions in every layout.

## What changes, and why

| Change | Why | Maps to |
| --- | --- | --- |
| One `glassEffect(.regular)` panel, snug around the keys with an 8 or 5 pt inset and corners concentric with the key arcs. Flat keys inside. No other glass, no nesting, no blur. | Groups the keypad as one control layer above solid content without turning keys into glass tiles. | Story 001, NFR Accessibility |
| Fallback: no panel, shipping keys on the opaque page, for Reduce Transparency, Increase Contrast and `--opaque`. | Solid and legible. | NFR Accessibility |
| Increase Contrast: a 1 pt key rim in the key's ink at 60 %. | Key edges are low contrast (below). | Index open question on key boundaries |
| Whole rectangular cell is each key's target, at least 44 × 44 pt. | The circle alone leaves dead corners. | NFR Responsive layout |
| Width cap 520 pt instead of about 450 pt. | Larger keys on iPad portrait and desktop windows (about 117 pt instead of the measured shipping baseline of 104.25 pt) while the keypad still leaves most of the height to the display. It changes every window wider than about 490 pt (450 pt plus padding). A judgement, not measured; needs a decision. | Story 001, NFR Responsive layout |
| Padding and gaps as in the table. | Room for the panel inset at 360 × 420. Changes spacing at every width. | NFR Responsive layout |
| Short landscape, when keys would fall below 44 pt: title and display leading, keypad trailing. | Keeps 44 pt keys. The display moves beside the keypad instead of above it; key positions within the keypad do not change. | NFR Responsive layout |
| Title in every standalone size (26 pt row in short windows). | Hierarchy at 360 × 420. | Story 001 |
| Hardware keys through a zero-size UIKit first responder (`pressesBegan`) instead of SwiftUI `onKeyPress`. | On an iOS 27.2 simulator `onKeyPress` missed Backspace, Return and Escape and saw Shift-8 as `8`. | Story 005 |
| Failure shown as one short line in the display stack, above the working. | Never covers the result, working, keys or window control (an overlay covered the working). | Story 006 |

## Failure notice

- Shown text (proposed fixture wording): "Connection failed. Try again." with a warning symbol, footnote size in the caption grey, one line, Dynamic Type capped at Large. The full sentence "Couldn’t calculate. Check the connection and try again." is announced and is the line's accessibility label. Identifier `calculator-network-error`.
- The line is part of the display's vertical stack, so nothing overlaps. The result gives up height and shrinks to fit. In short displays the working uses Body instead of Title 3 so the result keeps about 20 pt at 360 × 420; in side-by-side and tall layouts there is ample room.
- It goes after 3 s, on the next successful press, or on Reload or Close.

## Text ceilings

- Title: Title 2 (tall) or Headline (short), Dynamic Type capped at XXL, one line.
- Working: Title 3 capped at Accessibility 1 in displays of 120 pt or more; Body capped at Large in shorter ones. Truncates from the head, as shipping does.
- Result: 84 pt, one line, shrinks to 20 % with tightening; it is designed never to truncate "Can’t divide by zero" or a 12-digit value ([decision 003](../decisions/003-fit-results-to-the-window.md)). Rendering at 360 × 420 with a notice needs checking (007).
- Key glyphs: 42 % of the key's smaller side, 24–34 pt, times a Dynamic Type factor up to 1.3, at most 62 % of the key.

## Hardware keyboard

- Matched by `UIKey.keyCode`: Return and keypad Enter (equals), Backspace and forward Delete, Escape (All clear), Tab and Shift-Tab (move the ring), Space (press the ringed key).
- Everything else by `UIKey.characters`. With Shift held, if only the base `5`, `8` or `=` is reported, it is treated as `%`, `×` or `+` (US layout assumption).
- Command, Control and Option combinations pass to the system. Nothing is taken at the Home Screen, while the window menu is open or while the scene is inactive. The responder is reclaimed after rotation, the popover and a return from Home. The ring keeps its position through rotation; returning from Home remounts the screen, so the ring starts again from the next Tab.
- The first Tab rings AC; the first Shift-Tab rings `=`; then one key at a time in reading order, wrapping.
- Known simulator gap: XCUITest's `typeKey` for `.delete`, `.forwardDelete`, `.escape` and `.return` produced no `UIPress` here, so those handlers are checked only as mapping functions in the self-test. A literal newline arrives as HID 40 (Return). The keyboard-only route is Tab or Shift-Tab to Backspace and Space, and newline or `=` to evaluate.

## Host frame fixture

`--installed` models the shared top bar of NeoCloud Apps main `040e263`. It is a frame fixture, not the launcher; Apps requirements supersede older portfolio text.

- A 52 pt bar with a flat (no glass), centred window button, 56 × 44 pt target.
- Phone portrait (under 700 pt wide, at least 500 pt tall): button alone; the title is the content's first row. Otherwise the title is leading in the bar and the content has none.
- Popover, also on compact phones, rows 48 pt nominal (verify at least 44 pt rendered): **Home Screen** (keeps the session), **Reload** (new session), **Close** (new session, then the Home Screen). Reload and Close cancel queued presses, sleeping evaluations and the notice of the old session.
- Hidden at the Home Screen, so Reload or Close cannot discard the kept draft there.
- Glyph fade: about 2 s after open, reopen or reload, only the glyph fades to 60 %; the target, label and VoiceOver element remain; full opacity while VoiceOver focuses it or the menu is open; no animation with Reduce Motion.
- **Pending host decision:** whether the host fades the glyph, and to what. No shared frame code is changed here.

## State matrix

| State | Working | Result | Keys and frame |
| --- | --- | --- | --- |
| Launch, empty | blank | `0` | AC |
| Entering | terms so far | entry | C |
| Pending operator | `2 +` | `2` | `+` white with blue ring, Selected |
| Relative percent | `200 +` | `20` | C |
| Result | `144 ÷ 12 + 3` | `15` | AC |
| Loading (`--latency`) | unchanged | unchanged | presses queue in order |
| Arithmetic error | `8 ÷ 0` | `Can’t divide by zero` (red) | operators ignored; a digit starts fresh |
| Transient failure | unchanged, visible | unchanged, smaller | notice line above the working |
| Installed, Home Screen | — | — | icon; window button hidden; no keys taken |
| Installed, Reload / Close | blank | `0` | fresh session, no notice |

## Behaviour and local arithmetic limits

The model follows `src/calculator.js`: relative `%` after `+` or `−`, leading minus and `-0.` entries, a second operator replaces the first, a trailing operator is dropped at `=`, `±` and `%` on a result start a new entry, 12-digit entry cap, 12-significant-digit format. One serial queue per window applies presses in order; a transient failure is raised before the state changes.

It does not use the backend. It evaluates only `+ − × ÷` locally, makes no remote call, has no parentheses, powers or remainder, and does not apply `app/main.luau`'s 1000-character bound or its invalid-expression errors. Agreement with the backend is intended, not established.

## Contrast risks

- Glyphs on key fills use shipping tokens. The self-test prints pass or fail for glyph contrast checks and prints the key edge ratios as INFO lines; it does not print the glyph ratios.
- Pending: `#0066cc` glyph on a white face is about 5.6:1. In light mode the white face on the white page has no edge of its own; only the 3 pt blue ring (about 5.6:1 on white) marks it.
- Key edges against the page, computed from tokens: light digit about 1.1:1, light function about 1.5:1, dark digit about 1.2:1, dark function about 1.9:1 (self-test INFO), all below the 3:1 non-text guideline. The panel adds a group edge but not per-key edges; its rendered tint is not measured here. The Increase Contrast rim is the proposed mitigation.
- The notice line uses the caption grey (at least 4.5:1 on the page).
- The faded window glyph at 60 % must be measured on device.

## Alternatives compared

1. **Glass on every key.** Rejected: the issue asks not to turn every key into a glass tile.
2. **No glass.** Shipping. Kept as the fallback and comparison.
3. **Glass slab with opaque cut-outs plus a glass window button.** Rejected: two glass layers.
4. **Floating glass toolbar for clear and Backspace.** Rejected: moves key positions; the window frame already supplies the only floating control.
5. **Top overlay notice.** Rejected: covered the working at 402 × 874 and could cover the whole display at 360 × 420.
6. **Chosen:** one snug panel, flat keys, flat window button, inline notice.

## Unapproved deltas (need decisions)

- Glass keypad panel, its inset and radius.
- 520 pt cap and new padding and gaps.
- Side-by-side short landscape.
- Increase Contrast rims.
- Inline notice and its wording.
- Sign shortcuts, Tab/Shift-Tab ring and Space.
- Shift-5, Shift-8, Shift-= normalisation.
- Window glyph fade (host decision).

## Framework7 Svelte handoff (pinned)

`framework7` 9.4.0, `framework7-svelte` 9.4.0, `framework7-icons` 5.0.5, `svelte` 5.59.2, `vite` 8.4.0 (`package.json`).

| Proposal | Framework7 Svelte 9.4.0 | Note |
| --- | --- | --- |
| Window, page | `App theme="ios"`, `Page`, `PageContent` | Unchanged |
| Title | `Navbar large` or `BlockTitle large` | One title |
| Display | `.display`, `.caption`, `.result` | Unchanged, opaque |
| Keypad panel | `.keys` in `Keypad.svelte` | Illustrative, with the prototype's insets: `--calc-panel-inset: 8px;` (`5px` in short windows), then `padding: var(--calc-panel-inset); border-radius: calc(var(--key-radius) + var(--calc-panel-inset));` |
| Keys | `Button`, `calc-key-*` | Unchanged fills |
| Backspace glyph | `Icon f7="delete_left"` | Unchanged |
| Failure notice | Today a Toast at the top | Proposed: a line inside `.display` above `.caption`, `role="alert"`, `data-testid="calculator-network-error"`; cleared on the next success |
| Window menu | Launcher's shared toolbar (`--nc-menu`) | Not Calculator's; no shared edits |

Native-only: the glass panel. On the web, do not imitate refraction with `backdrop-filter` over a plain page; use a flat panel fill with a 1 px hairline, or nothing. Under `prefers-reduced-transparency: reduce` and `prefers-contrast: more`, drop the panel; under `more`, add the key rim. Without those queries, shipping styles apply. To check in the real host, in WebKit and Chromium: computed `backdrop-filter` on `.keys` is `none`; 44 pt keys at 360 × 420 under the launcher bar; the centred menu is uncovered. No native material parity is promised.

## Building the prototype

`CalculatorGlass.sh` compiles into a private `mktemp -d` folder under `$TMPDIR`, signs it ad hoc, installs it on `$SIMULATOR` (default `booted`) and launches it. The folder is removed on exit unless `KEEP_BUILD=1`; the simulator keeps its installed copy. With `--selftest` it exits 1 unless the console shows `ALL PASS` and no `FAIL |` line. If the script cannot run, use the `swiftc` line in the source header, copy the plist into the bundle as `Info.plist`, and install and launch with `xcrun simctl`. Launch with `--opaque` to compare with the fallback.

## Limits of this prototype

- Local arithmetic only (above).
- Backspace does not repeat when held.
- Shift normalisation assumes a US layout.
- State survives Home and rotation, not termination.
- The frame is a fixture, not the launcher.
- The self-test covers the model, key mapping, layout numbers and tokens; it is not interaction evidence.

## Related

- Stories: [001](../stories/001-open-calculator.md), [002](../stories/002-calculate-and-continue.md), [003](../stories/003-correct-an-entry.md), [004](../stories/004-change-sign-or-percentage.md), [005](../stories/005-calculate-with-keyboard.md), [006](../stories/006-recover-from-a-failure.md)
- Decisions: [001](../decisions/001-match-arithmetic-results.md), [003](../decisions/003-fit-results-to-the-window.md)
- Evidence: [007](007-liquid-glass-evidence.md)
