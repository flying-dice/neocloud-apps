---
type: design
status: "PROPOSAL"
---

# Keychain whole-window Liquid Glass study

A design proposal for review. The design choices below are proposals. It changes no approved criterion, and the [approved baseline](approved.md) stays authoritative until the product owner decides in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580). Evidence lives in [006-liquid-glass-evidence.md](006-liquid-glass-evidence.md). The task brief is [005-liquid-glass-brief.md](005-liquid-glass-brief.md).

The study is a native SwiftUI app for iOS and iPadOS 27, built from [../prototype/Glass/project.yml](../prototype/Glass/project.yml). It uses invented service and account names. It never holds a password, accepts password input, writes to the clipboard, saves metadata or contacts a network. It does not create real passwords, adopt existing items or offer undo.

## Intent

Keychain should feel calm and private. When the node cannot reach its credential store, the window says so and offers one way forward. When a library exists, people can tell near-identical accounts apart and act on the item they meant.

## Whole-window choices

**Availability fills the window.** This would replace the pane placement in story 014, which still governs the preview. Unavailable, checking and failed share one centred card with the purple key, the state and its cause. There is no Library pane, list, count or toolbar action behind it, because an empty list would look like a successful check ([story 014](../stories/014-check-keychain-availability.md)).

**One recovery control.** Retry appears under the failure message. While a check runs it reads "Checking…" and is disabled, and further taps do nothing. It is the only glass control on the screen. ⌘R starts it. The study requests keyboard focus when a check fails, draws a ring while focused and listens for Return on the focused control. Verify focus and Return with Full Keyboard Access. When the available height for the status view falls below 460 pt, reduce its tile to 50 pt and tighten the gaps so Retry stays in view at standard type.

**Glass for controls only.** Content sits on opaque grouped backgrounds. Glass is used for the floating item actions, Retry, the Add sheet buttons and the system toolbars. There is no nested glass or simulated blur.

**Identity shown once.** The item view puts the service and account next to their monogram. A fixed mask beneath them carries no information about password length.

**Similar accounts stand apart.** The shared start of an account is drawn in a muted neutral. The differing end is heavy, monospaced and in the label colour. Each item's artwork carries a badge with that ending. Digits sit on a filled badge and a letter sits on an outlined serif badge, so `octo-studio1` and `octo-studiol` differ in shape as well as glyph. The badge shows up to three trailing digits. The full account remains in the row.

**Actions keep their place.** The floating bar holds only Show or Hide and Delete, each in a fixed slot. The slots keep the same size and position whether the password is hidden, shown or waiting, so a quick second tap lands on the same control. Copy sits inside the password card beside the mask, and only while the password is shown ([story 005](../stories/005-copy-a-password.md)). An earlier draft put Copy in the bar, where it appeared under the finger that had just pressed Show.

**Actions follow the content.** On phones and short windows the bar floats at the bottom. In windows at least 700 points wide and more than 760 points tall, it sits 24 points under the password. Use the window before keyboard avoidance to choose the layout. Check that the bar stays in place when the keyboard opens. Labels show when they fit, otherwise the buttons become icons with spoken names.

**Every action names its item.** Each control passes the item it was drawn for. A tap left over from a previous item does nothing.

**Deletion names the item.** A system alert lists service and account, explains that every program loses the password, and offers Cancel ([story 009](../stories/009-delete-an-item.md), [decision 008](../decisions/008-delete-removes-the-password-itself.md)).

**Add in the sheet's own content.** The New Item sheet shows a sample identity and an Another Sample action. Cancel and Add share one glass capsule. At accessibility sizes the buttons can stack, with Add above Cancel. Check whether the safer action should stay first. Adding selects the new item with its password hidden.

**Momentary privacy.** When the app becomes inactive, an opaque cover hides the window and any sheet. Reveal, copy, pending item actions and alerts are cleared ([decision 004](../decisions/004-reveal-only-on-request.md)).

**Targets.** Every control has a hit area of at least 44 points, and item and sheet actions use 52.

### Alternatives rejected

- Three panes around the unavailable state. Two would stay empty and imply a library exists.
- Retry floating at the screen edge. On tall screens it drifts away from its message.
- The system split view. Explicit panes preserve the two width thresholds while keeping native navigation within each pane.
- Section headers per service. They repeated the service in every row.
- A strong blue selection tile. It risks making a muted prefix hard to read.

## Change map

| Change | Grounding |
| --- | --- |
| Availability card, cause, no library | [Story 014](../stories/014-check-keychain-availability.md) |
| One Retry, one check at a time, focus and announcement | Story 014, [story 013](../stories/013-know-when-the-keychain-is-waiting.md) |
| Three panes, two panes, one stack | [Decision 006](../decisions/006-three-columns-that-collapse-to-a-stack.md), index |
| Library returns with the chosen filter | [Story 002](../stories/002-browse-by-account.md), [decision 009](../decisions/009-group-by-account-in-the-sidebar.md) |
| Trimmed search on service and account | [Story 003](../stories/003-find-an-item.md) |
| Account ending and badge, item count | [Phase 2](phase-2.md), [story 001](../stories/001-browse-items.md) |
| Show and Hide cleared on every move | [Story 004](../stories/004-show-a-password.md), decision 004 |
| Copy in the card while shown | Story 005 |
| Delete alert, stale taps ignored | Story 009, decision 008, story 013 |
| Add sample, Cancel, Keep Editing | [Story 006](../stories/006-add-an-item.md), [story 008](../stories/008-keep-or-discard-an-unsaved-item.md) |
| Duplicate pair refused | [Decision 002](../decisions/002-never-overwrite-a-password.md) |
| Empty library with one Add | Phase 2 and story 001 |

## Proposed acceptance wording

These are proposals, separate from approved scope. Story 014 governs availability and takes precedence over the historical [story 010](../stories/010-recover-from-a-failure.md).

- Unavailable shows "Keychain unavailable", the reason "An operator-installed host credential adapter and owner authorization are required." and "The contents of this store are unknown."
- A failed check shows "Couldn’t check Keychain" with its cause. The study's timeout fixture uses "The check timed out." Other causes, such as offline or a malformed reply, need their own sentence. Each ends with "Try again when the node is reachable."
- Retry starts one check and is disabled until it ends. Focus moves to Retry after a failure.
- No item metadata, count or credential control appears in any availability state.
- Show, Copy and delete state never carries from one item to another. Hide stays available during a pending Copy and immediately invalidates its reply.

## Launch flags and operator steps

| Flag | Effect |
| --- | --- |
| none | Unavailable |
| `-availability checking` | Checking, then unavailable |
| `-availability failed` | Failed, with focus requested on Retry |
| `-availability timeout` | Unavailable, checking, failed, then Retry leads to unavailable |
| `-demo library` or `-demo empty` | Labelled demo library, full or empty |
| `-selected` | Opens github.com with octo-studio1 |
| `-removeOnRefresh` | The first refresh removes github.com with octo-studio1 |
| `-frame 360x420` or `-frame 320x568` | Narrow window inside the simulator |
| `-fixtureDelay n` | Delay unit in seconds, clamped to 0 to 10 |

For the timeout journey, launch with `-availability timeout`, read the first state, wait for the failure, then press Retry or ⌘R and read the final reason. For the library, launch with `-demo library -selected`, then show, switch accounts, filter, search, refresh and delete.

## Accessibility settings

These describe intent and need checking.

- **Reduce Motion.** Only system transitions are used.
- **Reduce Transparency.** Text never depends on glass, so an opaque system fallback should keep meaning.
- **Increase Contrast.** Proposed tokens are #0059B2 for the Retry fill, #51515A and #C4C4CC for the muted prefix, #B51214 and #FF7A73 for destructive text, and #DCDCE4 and #3A3A42 for selection. Sheet text uses #0059B2 and #7CB8FF. See [rendered samples](006-liquid-glass-evidence.md) for measurements and limits.
- **VoiceOver.** Rows read service and account. The password reads Hidden or Shown. Changes, copies and deletions are announced.
- **Keyboard and desktop.** ⌘R triggers Retry. Return depends on keyboard focus. Verify that separately on a device. Every action is a button. Hover and the window menu belong to the host.
- **Large text.** Account endings wrap in full. The mask and action icons keep a fixed size.

## Decisions needed

1. Keep the 900 and 700 pt thresholds for the library and the 360 × 420 minimum. Decide whether to suppress panes during availability checks, move actions at 760 pt and compact the status view below 460 pt.
2. Search in a drawer under the title and Add in the toolbar. The shared phone frame and Phase 2 pair search with Add near the bottom.
3. A shared empty state with one large Add, and its fallback when Add is unavailable.
4. The blue and contrast tokens above.
5. The monogram tile with an ending badge in place of the small upright key.
6. The neutral selection tile in place of the card's tile.
7. The momentary privacy cover.
8. Whether `GitHub.com` and `github.com` are one service. The duplicate guard in this study ignores service case and preserves account case. The index leaves this open.

## Framework7 mapping

A possible mapping to [003-framework7-port.md](003-framework7-port.md) and the [Framework7 v9 Implementation Standard](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47972369), on Framework7 9.4.0 with Svelte 5.59.2 and the iOS theme. Preserve the host’s single health request, pre-script checking message, live status and exact reason text on both mount URLs. Only the fixture simulates a sequence. Cancel old callbacks when changing routes, restore focus after overlays and check Escape with each topmost surface. Keep unavailable controls out of the DOM. Any exception to the shared controls needs review before a port.

| Study part | Framework7 Svelte |
| --- | --- |
| Availability card | Shared EmptyState hierarchy on Page with a recovery Button and Preloader. Review an inset Block variant only if the shared layout cannot express the two-part message |
| Panes | Views in a master-detail layout at the same widths |
| Library and list | List inset with List Item rows, Searchbar in the Navbar |
| Item actions | Toolbar bottom with two Buttons, Copy as a Button in the card |
| Delete and discard | `f7.dialog` with Cancel |
| Add | Sheet with Cancel and Add Buttons under the draft |
| Empty library | Shared EmptyState. The study puts Add inside it, a proposed exception to the shared rule reserving that action for recovery. Keep collection Add separate unless approved |

The shared launcher frame owns the window menu and reserves space for it. Opened directly in a browser, the app applies the device's safe-area insets itself. Installed in the frame, it uses the insets the frame passes in and adds no window controls.

Native glass has no exact web equal. The fallback is a translucent fill with `backdrop-filter` where supported and an opaque fill elsewhere. Check the computed `backdrop-filter` and background in WebKit and Chromium, and with reduced transparency. Expect differences in refraction, focus rings, alert layout and scroll edges.
