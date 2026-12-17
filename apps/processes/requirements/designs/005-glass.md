---
type: design
status: "PROPOSAL"
---

# Processes · follow one instance

[Compare windows and replay](007-glass.md) · [Proposed checks and session brief](006-glass-brief.md) · [Swift study](../prototype/Glass/project.yml)

The [approved card](images/approved-os27.png), [migration decisions](003-neocloud-migration.md) and [story 017](../stories/017-inspect-a-scoped-neocloud-node.md) remain authoritative. The design question is whether someone can keep track of one process through a change of rank and recognise when their decision is no longer valid. The prototype uses invented readings and local outcomes throughout. It contains no provider access.

## What changes and why

| Keep | Try in this design | Reason |
| --- | --- | --- |
| Sortable phone table and tablet panes | One native Liquid Glass surface around search, sort and refresh. Flat controls inside. On the phone it floats at the foot, on wider lists at the top. The sort label yields to its icon during search. | [Phase 2](phase-2.md) keeps the field reachable. Separate floating controls would take more reading space. Glass on rows would change their contrast during scrolling. |
| Name, PID and resident memory | Put the literal PID and UID below the name, then resident memory. Give ticks the right edge and use tabular digits. The inspector wraps the full name and boot ID. | Preserve the comparison axis when names vary. Under story 017 CPU means cumulative ticks since start. Percentages, account names and command arguments would imply capabilities the provider lacks. |
| CPU sort and search | Rank by ticks, break ties by lower PID. Mark selection with a check, weight and purple stripe. Pin a filtered-out selection separately from matches. | [Finding](../stories/002-find-a-process.md) and [sorting](../stories/003-sort-the-list.md) must survive changes of rank. Row numbers and colour alone both fail here. |
| Actions under the inspector header | Keep Terminate blue. Mark Force Terminate with a different symbol and destructive red. Keep both visible with a reason if unavailable. Try moving the explanation for enabled actions into the alert. | [Action placement](../decisions/012-actions-sit-under-the-header.md) keeps the target in view. A swipe ending could catch a row as it moves. Red on both buttons gives the two consequences the same weight. Moving the explanation saves space but delays the warning. Test this departure from decision 012. |
| Confirmation every time | A native alert names the process, PID, start tick, scope and consequence. Cancel is the proposed Return default for Force. Verify keyboard delivery against the simulator findings. Terminate may be ignored. Keep outcomes in the inspector. | [Confirmation decision](../decisions/003-confirm-every-ending.md) and [results](../decisions/011-report-results-in-the-inspector.md). The first system popover exposed only Force in the tested phone layout. |
| A reading every two seconds by default | Show scope and interval above the table. Keep 1, 2, 5 seconds and Never, plus a manual reading. Retain the last good values and disable endings after a failed refresh. | [Interval](../stories/004-choose-how-often-to-refresh.md) and [failure](../stories/013-keep-working-when-a-reading-fails.md). Manual refresh at Never is proposed. A blank table would obscure the evidence needed during a failure. |
| This Machine | Pair memory and load with kernel, boot and uptime. Group the missing measurements. | Story 017 requires explicit unavailability. A zero would be a reading. |

A decision belongs to one presentation and one boot, PID and start tick. Recheck the token and current selection, management and freshness. Withdraw on interruption, loss of permission or identity change. A replacement must be opened afresh. If the selection changes during an ending, keep progress with its original identity. Last result on the list reopens that inspector, including after a successful ending. Only the most recent outcome is retained. In a future port the provider must still enforce identity, managed scope and delivery. The study models one fixed operator scope. It cannot verify cross-origin rejection, reconnect, provider latency or live permissions.

## Layout proposals

The phone stack opens on the list, one step from the full-screen section menu. Preserve this on rotation. Below 700 pt or at accessibility text sizes use one pane. At 700–899 pt give the list at least 340 pt and offer sections in a dismissible sheet. From 900 pt add a 238 pt sidebar. The list grows to 420 pt and the inspector receives the remainder. This follows [story 014](../stories/014-use-a-narrow-window.md) except for the proposed phone and text-size overrides. The first system split kept its sidebar on mini and hid the names. Explicit widths let the readings set the minimum. Decide whether to keep these overrides, memory placement, alert detail and the stronger action colour after the sessions.

## Framework7 Svelte handoff

Use the [pinned 9.4.0 components](004-framework7.md) with Svelte 5.59.2 and the shared iOS frame. Keep the launcher's menu space and status inset in Apps, the device safe area on direct visits and one title at rest. Use View, Page and Navbar per pane, a Panel for tablet sections, a ListItem with footer and after slots for each process, Chip for state, Block and List for facts and the shared EmptyState for recovery. Pair an inline Searchbar with flat Button controls inside one Toolbar, a Popover with checked options and a Dialog with explicit focus and cancellation. Restore focus to the trigger or inspector heading when disabled. Recheck keyboard order after every breakpoint change.

SwiftUI refraction and motion are native effects. A web fallback can be fully solid. Inspect computed filters on the whole bar, input and pseudo-elements in both engines while scrolling and with transparency reduced. Use the [reference measurements](007-glass.md) before proposing token changes. Keep this port separate from the design review.
