---
type: design-proposal
status: "Proposal. Not approved. The approved card and design 003 remain authoritative."
---

# Terminal Liquid Glass study (issue #3)

This proposal answers [issue #3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-terminal/-/issues/3). It keeps the prompt, the last output line and the session state visible while a person types, scrolls, rotates and resizes. The runnable study lives in `requirements/glass/`. The task brief is [007](007-brief.md). Measured results and captures are in [008](008-evidence.md).

## What the study is

A native SwiftUI app for iOS and iPadOS 27 with a synthetic provider, a synthetic shell and a recording sink. It makes no network requests and runs no commands. Copy writes a local clipboard inside the app. Paste types a fixture string. The system pasteboard is never read or written.

## Principles

1. The grid is the product. It is one opaque near-black surface that takes every row the window can give.
2. Glass belongs to controls above solid content. Each control cluster is one glass shape holding flat 44 × 44 controls.
3. Chrome follows the system appearance and stays solid. Status text sits on that solid chrome.
4. Nothing covers output. The state line, Latest and Copied take rows from the grid.
5. Every consequential action names the session it was made for. A late, repeated or stale action does nothing.
6. Cancel is the default answer to every question.

## Comparison with the approved card and the shipping window

| Area | Approved card and design 003 | Shipping web window (measured, see below) | Proposal |
| --- | --- | --- | --- |
| Bar | The card draws Title, Session and New Session. More was added later by the ruling in design 004 | Three separate 44 pt round buttons with 16 px blur | Session in one leading cluster. New Session and More share one trailing cluster. The title or the launcher menu sits in the centre |
| Chrome in light appearance | Light chrome (decision 004 ruling) | Workspace computes `#000` in light and dark | Solid system background in both appearances |
| Grid | Dark canvas in a rim | `#000` screen, 13 pt at 23.5 pt pitch (31 rows) at 402, 17 pt at 29 pt pitch (35 rows) from 700 | Opaque `#0A0D12` grid, full width, system monospaced at the card's 13 pt (17 pt from 700), Dynamic Type up to 2.4 × |
| Touch keys | Seven keys under the canvas | `#242426` key group, no computed backdrop | One fitted glass strip, seven flat keys, 44 pt tall, at least 44 pt wide at 320 |
| State | A bar under the terminal (decision 006) | Bar under the terminal | Same, also carries Latest and Copied |
| Scrolled back | Latest button over the canvas foot | Round Latest button over the canvas | Latest in the state line with a count of new batches |
| Confirmations | Cancel focused | Framework7 dialog | System alert with Cancel as the default action, in the system's own colours. The shared tint applies only to the study's custom controls |

What stays. One column, one session, the More menu (design 004), the two confirmations, the Session sheet fields, the provider bounds of design 003, the unavailable default.

What changes. The bar groups controls into clusters. Latest and Copied move out of the canvas. The key row becomes one glass strip. Chrome becomes solid light in the light appearance.

## Shipping baseline (measured)

Measured on an isolated export of `04b48b3` in Playwright against the synthetic loopback fixture with card bytes, default qualified provider with no scope, no live host. Both WebKit and Chromium gave the same values.

- `.tm-workspace` computes `rgb(0, 0, 0)` in the light appearance as well as dark. This conflicts with the light chrome ruling.
- Session, New Session and More each compute `saturate(1.8) blur(16px)` over `rgb(36, 36, 38)`. `.navbar-bg::before` computes `blur(2px)`.
- The key group, the Tab key and the terminal input compute no backdrop filter.
- At 402 wide the grid draws 31 rows at 23.5 pt pitch. At 834 it draws 35 rows at 29 pt. In a 320 × 320 window it draws 7 rows.
- At 320 standalone, New Session starts at x 200. With an injected `data-nc-frame` phone frame the trailing group starts at x 148 and crosses the centre. The title moves out of its way to x 78, so they do not overlap. The host must verify which reservation wins, the portfolio's trailing placement or the vault's free centre.
- At 834 the title is leading (x 16, 138 wide) and Session moves into the trailing group at x 654. The keys centre at 608 wide.

Desktop follows the iPad proportions of design 005. The study uses one composition from 700 points and checks iPad 11 inch portrait and landscape.

## Layout

- **Bar.** Solid system background. Leading cluster 88 pt wide (Session, plus the fixture flask when fixtures are on). Trailing cluster 88 pt wide (New Session, More). The centre keeps the title, Headline below 700 and Title 3 from 700, scaled to fit. With `-TSLauncher 1` the centre holds the launcher's window menu.
- **Grid.** Opaque from edge to edge. Columns and rows come from the measured cell. The grid follows the newest output, keeps the prompt and cursor in view after every size change, and holds its position while scrolled back.
- **State line.** Hidden while a shell runs and follows output. One sentence with an icon, plus one 44 pt action where there is a next step.
- **Strip.** Shown while a shell is live and there is no hardware keyboard, and always below 700. It rides above the software keyboard because the column ends where the keyboard begins.
- **Session sheet.** Medium and large detents, Done at 44 pt, the six read-only rows and the sentence "Closing the window ends the shell." The session identity appears only as a fixture diagnostic.

## States

| State | Grid | State line | Input |
| --- | --- | --- | --- |
| Unavailable (default) | Empty | Terminal isn’t available. No shell provider is installed on this host. Try Again | Refused |
| Starting | Empty | Starting the shell… | Refused (design 003 qualification) |
| Running | Output, prompt, cursor | None | Sent |
| Scrolled back | Held position | Scrolled back · N new batches below. Latest | Typing returns to the newest output |
| Away | Output, prompt, no cursor, held text never shown | Offline. Typing sends on reconnect. With a count once typed. Offline. Typing is full and new keys are dropped, at the bound. Latest when scrolled back | Held up to 1 MiB, then refused |
| Exited, signal | Output kept, no prompt | The shell exited (with code N). New Session | Refused |
| Ended, replaced | Output kept | The sentence of story 008. New Session | Refused |
| Revoked | Output kept | The host no longer recognizes this session. Its output stays here to read. New Session | Refused |
| Failed | Empty | The provider's sentence. Try Again | Refused |

## Identity rules

- Each session has an id and a generation. A replacement that reuses the id has a new generation.
- Output, echo, drop, reconnect, exit, revoke and lease events must match the current identity and a live phase.
- Keys carry the session the view was showing when they arrived.
- Try Again, New Session and Paste carry the phase epoch from the moment the control was drawn. A later phase change, including a repeat of the same failure, refuses them.
- Each question has its own action number. Confirm and Cancel act only on the pending question with that number, for the session that is still live. A second confirm does nothing.
- The latest size is sent once when the connection returns. Sizes during the outage are not sent.
- The synthetic shell clears its line, history and escape state when a new identity writes to it.

## Deviations from the card, with reasons and limits

| Deviation | Reason | Limit |
| --- | --- | --- |
| Grouped clusters in place of separate round buttons | One glass shape per side reads as one control group and keeps the centre free for the launcher | Untested with participants. The web host may reserve the trailing edge differently (see the 320 finding) |
| Inline title on wide windows in place of the card's 34 pt large title | The large title costs about one grid row on iPad and two in landscape | Proposed decision below |
| Latest and Copied in the state line | Decision 006 places state under the terminal, and nothing should cover output | The grid gives up the state line's height while scrolled back. At a phone width the sentence and Latest stack, about four grid rows in the captures |
| One glass key strip | The card's key row becomes one fitted control over solid chrome | Glass rendering on the web depends on computed `backdrop-filter`, which is absent today |

## Proposed decisions for approval

- **Foreground on the tint.** The approved tint stays (#0066cc light, #409cff dark). White on #409cff measures about 2.8:1, so the study draws the state action and the latched Ctrl in black on the tint in the dark appearance (about 7:1, computed, not yet measured on a render). White stays on #0066cc in light. Risk. Black on blue departs from the shared controls' white labels and needs the portfolio's agreement.
- **Title on wide windows.** The study uses a compact Title 3 title from 700 to give rows to the grid. The card's large title remains the approved baseline until this is decided.

## Stories

| Behaviour | Story |
| --- | --- |
| Unavailable default, Try Again, failed start | [006](../stories/006-recover-from-a-failed-start.md), [001](../stories/001-open-a-shell.md) |
| Typing, keys, Ctrl | [002](../stories/002-type-and-run-commands.md), [011](../stories/011-reach-keys-a-touch-screen-lacks.md) |
| Scrollback, Latest | [003](../stories/003-read-the-output.md), [015](../stories/015-keep-heavy-output-from-freezing-the-window.md) |
| Rows and columns follow the window | [004](../stories/004-follow-the-window-size.md), [012](../stories/012-text-follows-system-text-size.md) |
| Exit, end, replacement, revocation | [005](../stories/005-know-when-the-shell-ended.md), [008](../stories/008-leave-no-shells-behind.md) |
| Offline and held typing | [007](../stories/007-keep-going-through-a-dropped-connection.md) |
| Copy and Paste, multi-line question | [010](../stories/010-copy-and-paste.md), [017](../stories/017-confirm-a-multi-line-paste.md) |
| New Session question | [016](../stories/016-confirm-before-replacing-a-running-shell.md) |
| Session sheet | [014](../stories/014-check-what-i-am-running-in.md) |

## Caveats

The Swift is illustrative. It proves layout, states and identity rules against fixtures. The synthetic shell knows a few commands and draws no escape sequences beyond arrows. The provider, its delays and its identities are invented for the study. None of it is product code.

## Verification gaps

- Command-I sent with `typeKey` did not open the Session sheet on the iPhone simulator. Hardware shortcuts need a check with a connected keyboard.
- Arrow keys do not repeat when held.
- Reduce Transparency and Reduce Motion are approximated by `-TSReduced 1` where the simulator setting cannot be driven.

## Rejected alternatives

| Alternative | Reason |
| --- | --- |
| System `NavigationStack` toolbar | It measured 36 × 36 for Session on iPhone 17 portrait, and its scroll-edge treatment let output run under a translucent bar in landscape, hiding the title and the prompt |
| Latest floating over the canvas | It covers output |
| Separate glass circle per key | Seven glass shapes in a row read as decoration and nest poorly over the keyboard |
| Echoing held input while away | Held input may be a password |
| Accepting input while starting | Design 003 accepts input once the session opens |
| Clearing a question through the alert's binding | SwiftUI can clear the binding before the button's action runs, so the action would see no pending question |

## Framework7 mapping

Pinned as in design 005. `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0, `@sveltejs/vite-plugin-svelte` 7.3.2, `framework7-icons` 5.0.5, `@xterm/xterm` 6.0.0, `@xterm/addon-fit` 0.11.0.

| Study | Framework7 Svelte |
| --- | --- |
| Leading and trailing clusters | `Navbar` `NavLeft` and `NavRight` holding `Link`s inside one `tm-` cluster element with one backdrop filter |
| Title or launcher centre | `NavTitle`, left empty when the host frame reserves the centre |
| Grid | xterm in `tm-screen`, unchanged |
| State line with Latest | `Toolbar` or product block with `Preloader` and one `Button` |
| Strip | One `tm-keys` element with a backdrop filter and seven flat `Button`s |
| More | `Popover` with a menu `List` |
| Session sheet | `Popup` with `List` |
| Confirmations | `Dialog` with Cancel first and focused |

Host fallback. Where WebKit or Chromium computes no backdrop filter, the cluster and strip draw the solid secondary system fill that `-TSReduced 1` shows. The web check must read the computed `backdrop-filter` of the cluster and strip elements.

Native-only differences. The study uses `glassEffect`, system alerts and sheets, `UIKeyInput` with hardware key commands, Dynamic Type and safe areas. The web window approximates glass with `backdrop-filter`, uses Framework7 dialogs, and follows the visual viewport for the software keyboard. Material parity is not promised.

## Running the study

```
cd requirements/glass
xcodegen generate
xcodebuild -scheme TerminalStudy -destination 'platform=iOS Simulator,name=iPhone 17' test
```

| Argument | Values |
| --- | --- |
| `-TSScenario` | `unavailable` (default), `starting`, `running`, `flood`, `scrolled`, `away`, `exited`, `signal`, `ended`, `replaced`, `revoked`, `failed` |
| `-TSAppearance` | `light`, `dark` |
| `-TSLauncher 1` | Installed launcher menu in the centre |
| `-TSFixtures 1` | Fixture controls (off by default) |
| `-TSHardwareKeyboard` | `0`, `1` |
| `-TSPresent` | `session`, `newSession`, `paste`, `copied` |
| `-TSCtrl 1`, `-TSSelect 1` | Ctrl latched, one line selected |
| `-TSReduced 1` | Solid fills in place of glass |
| `-TSWidth`, `-TSHeight` | Bounded window centred in the device, for 320, 360 and 568 |
| `-TSFastClock 1` | Short delays and test probes |

The More menu opens only by tapping it.

## Proposed acceptance wording

Proposed for review. These add to the approved criteria and replace none of them.

- The prompt and cursor stay visible after rotation, a window resize or the software keyboard appearing, while the person was following output.
- No control, notice or button draws over terminal output.
- Session, New Session, More, Done, each key and each state action has a 44 × 44 point target.
- In the light appearance the bar, the state line and the keyboard are light.
- A confirmed paste or New Session runs at most once, and only for the session it asked about.
- Input typed while the connection is away is never displayed.

## Open questions

- Which reservation wins in the host frame at 320, the portfolio's trailing placement or the vault's free centre?
- Should the web workspace behind the grid follow the light appearance?
- Should the state line hold a constant height while scrolled back, so the grid's rows do not change?
- Should arrow keys repeat when held?
- Should the Session sheet show the identity outside fixtures?
- Is 1 MiB the right bound for held input, and should overflow say so?

## Related

- [Terminal in Fleet](003-neocloud-migration.md), [The More button](004-more-button.md), [Framework7 Svelte](005-framework7-svelte.md)
- [Task brief](007-brief.md), [Evidence](008-evidence.md)
- Decisions [004](../decisions/004-the-canvas-is-always-dark.md), [006](../decisions/006-say-the-state-in-a-bar.md), [007](../decisions/007-a-key-bar-on-touch-widths.md), [008](../decisions/008-hold-what-is-typed-while-away.md), [009](../decisions/009-ask-before-the-risky-thing.md)
