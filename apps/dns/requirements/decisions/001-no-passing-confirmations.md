---
type: decision
decided_on: 2026-12-20
---

# No passing confirmations

Nothing in DNS confirms a result with a message that comes and goes. A result shows where it happens: a new name opens,
a deleted name goes, a saved setting shows its new value where it is listed. Deleting a name is asked first, so the
Undo that a passing message used to carry is no longer needed.

## Rationale

The house style has no toasts (packages/shell/STYLE-GUIDE.md rule 18), as iOS 18 has none. The earlier design deleted
at once and offered Undo in a message for 7 seconds, and confirmed adds and saves the same way. Without that message,
an unasked delete could not be taken back, so the delete is asked first, as iOS 18 Contacts asks before Delete Contact
(measured on the iOS 18.6 simulator: an action sheet with Delete Contact and Cancel). Decided by the migration agent
under the standing house rules; the product owner may revisit it.

## Related

- Story: [Add a name](../stories/004-add-a-name.md)
- Story: [Delete a name](../stories/005-delete-a-name.md)
- Story: [Change the port, upstream servers and logging](../stories/007-change-the-port-upstream-servers-and-logging.md)
- Design: [DNS](../designs/001-dns.md)
