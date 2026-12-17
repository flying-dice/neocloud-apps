---
type: design
status: "PROPOSED"
---

# DNS · Liquid Glass window study

This is a proposal for review. The [approved baseline](approved.md) remains authoritative and nothing here changes approved criteria. Proposed wording is listed at the end. The prototype is in [prototype/Glass](../prototype/Glass/README.md).

**Evidence.** The [independent review](006-liquid-glass-evidence.md) records builds, captures, browser comparisons and simulator checks. The [participant guide](005-liquid-glass-brief.md) is for future sessions.

## Intent

Each row states which saved name goes to which address. One concise line says whether the service is available, and it stays apart from saved names, saved settings and save results. System bars, search, sheets and dialogs provide the glass. The narrow window fixture uses one native glass surface for its flat controls. Content and the notice are solid, and no material sits on another.

## Reference, shipping and proposed

The card shows 5 names and 6 addresses, including archive.example.test with an IPv6 sibling and a wildcard. The study's fixture has 7 names and 10 addresses so that IPv6, similar long names and a wildcard can be tested together.

| Area | Card | Shipping (Framework7) | Proposed #4 | Trace |
| --- | --- | --- | --- | --- |
| Phone entry | Names stack with Back | Menu as the root, then Names | The full-width DNS menu is the root and the app opens on Names. Choosing a menu row always opens it. | Shared iOS frame, decision 006 |
| Row | Tile, name, mono address, `Also *.name` | Phones omit the tile. | Same order. The tile appears in wider lists only. Names and IPv6 show their exact ASCII text and wrap by character with hyphenation off, so no line end shows a hyphen the name lacks. They are never truncated. Addresses use 85 % label ink. | Phase 2, story 014 |
| Count | "5 names, 6 addresses" | Same | "7 names · 10 addresses". While filtering, both counts show as shown of total. | Phase 2 |
| Add | Top bar | Bottom with Search on the phone, top on the tablet | Bottom with Search below 700 wide or 500 high (phone landscape included). Wider panes keep Add and Refresh in the bar and a search field under the title. Return in search lowers the keyboard and keeps the filter. | Shared iOS frame |
| Detail | Tile, name, "Address record", Answers for, Other addresses, Delete Name | Multiple addresses use Delete This Address. | Tile with "Saved IPv6 address", the name, then → address. The literal `*.name` appears under "Also saved for". Other saved addresses appear once each. The concise service line sits under the header. Copy Address (`detail.copy`) in the bar copies the exact saved address. The button reads "Delete Name" for a name with one address and "Delete This Address" when it has several. Both are read as "Delete plex.home at fd00::20". | 016, decisions 009 and 010 |
| Service | Dot and "Answering on port 53" | Service unavailable in Overview and Log | The menu has a Service group (Overview with "Unavailable" or "No service" in the docked sidebar, and Log) and a Saved group (Names and Settings) with blue icons. Both counts show in the portrait phone menu and in the list header. | 016 |
| Settings | Prototype list and editors | Separate settings editors. | Each setting keeps its own draft, and the list marks unsaved ones with an icon and the word Unsaved. Upstream may be empty, and the screen then says only saved names are answered. Copy talks about saved preferences and never claims live behaviour. | decision 008, story 007 |
| Freshness | — | Polling | Refresh in the list bar and in the stack's detail bar, plus pull to refresh. Older snapshots are dropped. Selection and drafts survive. Only a removed selection closes. | story 015 |

### Layout and breakpoints (for approval)

- **Three panes.** From 900 × 500 the panes are explicit, each with its own navigation stack, at the card's proportions (192 · 330 · rest of 1032), scaled with the window.
- **Two panes.** From 700 wide, the list (34 %, 280 to 340) sits beside the detail. Under 500 high, this proposal changes the two-pane threshold from 700 to 600 wide, so 874 × 402 keeps the list beside the detail and keeps Search and Add in the list pane. The menu opens from the list's bar, full width on a phone and as a 280-point drawer on a tablet. While it shows, the panes behind are hidden from assistive technology, and Close, Escape or a tap on the dim closes it.
- **Stack.** Below that the window is a single stack.
- **One window.** The study supports a single scene (`UIApplicationSupportsMultipleScenes` is false), so one route state never drives two windows.
- **Overview and Log** take the list's and the detail's room at every width.
- **Shared route state.** One route state (pane, selection, setting, menu, detail) is seeded once. Keep the route, selection and drafts through rotation, resizing and refresh. Base breakpoints on the window size before keyboard avoidance.
- **iPad hosts.** A floating window on an iPad host can cross both breakpoints while in use. This needs live resizing checks.
- **Narrow previews.** Use `-width 360 -height 420` and `-width 320 -height 568` inside a larger simulator. Below 700 wide the preview draws a flat search field and Add inside one glass bar at the bottom, because the system puts a regular-width window's search at the top. Phones and phone landscape keep the system bottom toolbar.

## Decisions to make

1. **Undo for removal.** The proposal keeps decision 009, so Delete acts at once and offers Undo for 8 seconds, which reopens the record. Undo keeps its full lifetime even when a save result arrives. That result is announced instead. `-deleteMode confirm` is a comparison alert only, with an explicit Cancel. It closes if its record goes or the selection moves. While that Undo is live, or a delete is in flight, other Delete buttons are unavailable and the store refuses further deletes, so the first Undo stays valid. There is no swipe delete.
2. **Add placement** follows the shared iOS frame.
3. **Unsaved marker** in Settings is new.
4. **Duplicate refusal** marks Address and keeps both fields. Editing either field clears it, and focus moves to Address.
5. **Solid notice.** The notice is a solid bar in the content's bottom inset above the toolbar. A glass toast over the glass search bar was rejected in the first review.
6. **Discarding a draft.** Story 008 specifies a popover or action sheet. In the simulator the system popover hid Keep Editing. This study proposes an alert that presents both actions. Check Escape and focus recovery with a physical keyboard.

## Interaction safeguards

- **Add.** One submit runs at a time. The whole draft is captured at submit. While saving, the fields keep focus but ignore input and the wildcard switch is disabled. A result changes the draft only if it is still exactly what was submitted, so later typing is kept and a stale refusal never appears. A compressed IPv6 or a mixed-case name with a trailing dot counts as a duplicate.
- **Addresses.** Address validation rejects embedded NULs and zone identifiers.
- **Delete.** It acts on the ID captured at the tap. A record already removed elsewhere offers no Undo.
- **Undo.** It clears a search that hides the record and reopens it. A pair already restored elsewhere is selected once without being added again.
- **Snapshots.** A pair appears once even if an agent adds a duplicate.
- **Settings.** Saving or reverting one setting leaves the other draft alone.
- **Refresh.** Stale snapshots are ignored.

## Candidate acceptance criteria for product review

These proposals supplement [story 016](../stories/016-fleet-dns.md) for discussion. Existing stories and the approved card remain in force.

- Given three saved addresses for one name, selecting an address or a sibling shows the chosen pair. Filtering and rotating during Refresh preserve that choice unless the exact record disappears. A late response cannot reopen the removed record.
- Given an unavailable adapter, saving a setting changes only the saved preference. Overview and Log still report the missing service. Reverting a second setting preserves the first draft or saved value.
- Given a refused duplicate, editing either part permits a corrected submission without retyping the other. One submission captures the complete draft, including its wildcard. A successful correction opens the new pair even if the filter hid it.
- Given a deletion, identify the name and address, reserve a separate Undo area for the full eight seconds unless dismissed or used and prevent a second deletion from replacing the first Undo. On restoration, open the pair exactly once.

## Framework7 mapping for a separately approved port

Keep the [pinned stack](003-framework7-svelte.md) with Framework7 and framework7-svelte 9.4.0, iOS theme and Svelte 5.59.2. Use the existing shared frame. Direct visits own their device insets. Installed windows reserve the first toolbar for the launcher menu and respect launcher insets. Avoid applying the top inset twice. Retain focus on the active pane through width changes. Native optical effects have no exact CSS equivalent. Compare a single filtered surface with an opaque grouped fill in both engines.


| Native | Framework7 9.4 | Note |
| --- | --- | --- |
| Record rows and detail | `List`, `ListItem`, `BlockTitle`, `BlockFooter` | Preserve the exact spelling with wrapping and hyphenation disabled. Include the address in each accessible name. |
| Add and settings | `Popup`, `ListInput`, `Toggle`, `Button` | Return focus to the invalid field or saved detail. Escape keeps editing at a discard prompt. |
| Bottom Search and Add | `Toolbar` with `Searchbar` and `Link` | Already shipping. Verify computed backdrop styles in WebKit and Chromium. |
| Solid notice with Undo | The existing notice markup and `Button` | `Toast` is not registered in `src/main.js`. Adding it is a new module that needs approval. |
| Confirm (alert) and Discard | `Dialog` (registered) | Cancel or Keep Editing takes focus. |
| Explicit panes and menu drawer | `Page`s and `Panel`-like layout from the existing shell | Match the 192 · 330 proportions. |
| Pull to refresh | `PageContent ptr` | Also a new module. Prefer the bar's Refresh link. |

## Accessibility (to verify)

- **Spoken text.** Each row is one element ("plex.home, IPv6 fd00::20"), and its hint gives the number of saved addresses. Save results and refusals are announced.
- **Status and targets.** Status uses a symbol and words. Undo and Dismiss have 56-point targets inside their labels. The menu rows, other addresses and Delete have 44-point targets.
- **Dynamic Type.** At accessibility sizes the tile is hidden so text keeps its width.
- **Contrast.** The address uses 85% label ink. Measure its contrast in both appearances.

## Proposed wording (outside approved criteria)

- "7 names · 10 addresses", and while filtering "3 names · 4 addresses of 7 names · 10 addresses"
- "plex.home is already saved with fd00::20. Change the address or the name."
- "Leave out the zone after %."
- "plex.home at fd00::20 was removed elsewhere"
- "Other addresses stay saved. To change an address, delete it and add the new one."
- "This host can’t run or ask the DNS server. Saved names and settings stay editable."
- "Leave empty to answer only your saved names."

## Known risks

- **Small windows.** Check the 360 × 420 window with the keyboard, bottom toolbar and notice present together.
- **Wrapping.** Character wrapping of very long names at the largest type.
- **Hidden principal title.** The detail hides its bar title and relies on the content heading, so check the VoiceOver order.
