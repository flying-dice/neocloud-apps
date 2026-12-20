---
type: decision
decided_on: 2026-12-20
---

# On iPad, Names is laid out as Notes and the other pages as Settings

On iPad the layout follows what is open. While Names is chosen there are three columns, as iPadOS Notes (style guide
rule 19): the DNS page (hidden at rest), Names, and the open name, with New Name top right of the rightmost panel
(rule 20). When the log or a setting is chosen, there are two columns, as iPadOS Settings: the DNS page, with that row
highlighted, beside the page. Names isn't on screen then, so neither is New Name; the page's own action (Save, Connect)
is top right. Choosing Names in the DNS page brings back the three columns, with the places put away.

With the places out in portrait, they push Names and the open name aside, and the name keeps its width, dimmed. Nothing
is squeezed. The sidebar button then sits at the leading edge of the DNS column's bar and puts the places away (rule 19,
as Chats' Filters and the kit's split view, which put it in the first visible column's bar); Control-Command-S does the
same, as in Notes, and tapping the dimmed name is a second way. In landscape all three sit side by side.

On iPhone nothing changes: one stack, DNS › Names › a name, and DNS › Log or a setting.

## Rationale

Rule 19 rests on places › list › item: the list is what you move through and the item is one of its things. The log
and the settings are not items of Names, so opening them beside Names (the earlier design) showed a list with nothing
chosen, hid the place they came from, and put Save where New Name belongs. A setting's page belongs beside the page of
settings, as in Settings. Measured on the iOS 18.6 iPad (7th generation) simulator in portrait (810 points wide):
Settings shows its list (about 320 points) beside the open page, with the open row highlighted and no button to hide
the list.

The earlier design squeezed the rightmost panel to about 115 points when the places came out in portrait ("No Name
Selected" broke a letter at a time). Measured on the same simulator: SwiftUI's own split view, given all three columns
in portrait, pushes the list and the item aside and dims the item instead (UIKit's displace), which is what the kit's
`nc-split-view-controller` already does below 1000 points. The prototype uses it while the places are out and keeps
the list beside the item at rest. That layout draws no sidebar button while the places are out, so the prototype's
DNS column carries its own, with the system's name, identifier and frame (a fix from the second review). Decided by the migration agent after the senior UX designer's review; the product
owner may choose otherwise (the review offered keeping Names in the middle column with the places beside it, which in
portrait leaves the page no room).

## Related

- Story: [Browse names](../stories/003-browse-names.md)
- Story: [Change the port, upstream servers and logging](../stories/007-change-the-port-upstream-servers-and-logging.md)
- Story: [Read the server's log](../stories/009-read-the-servers-log.md)
- Decision: [The app is laid out as Settings, with the names as Notes' list and item](002-laid-out-as-settings-with-names-as-notes.md)
- Design: [DNS](../designs/001-dns.md)
