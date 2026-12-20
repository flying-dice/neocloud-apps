---
type: decision
decided_on: 2026-12-20
---

# Results show where they happen

Every result and refusal is shown beside what it is about, never in a passing banner: "Copied" with a tick in the row that
was copied; a refused show under the password; a refused add under the fields; a refused delete under Delete Item. A
keychain that can't be opened is the list's own page: "No Keychain" with the node's reason, or "Keychain Didn't Open" with
Try Again.

## Rationale

The house has no toasts (STYLE-GUIDE rule 18) and iOS 18 has none. The old design's banner with Retry is replaced by the
list's page with Try Again, as Chats and Assistants show theirs; a single failed request is told beside it and can be
asked again in place, so nothing on screen or typed is lost (story 010).

## Related

- Story: [Copy a password](../stories/005-copy-a-password.md)
- Story: [Recover from a failure](../stories/010-recover-from-a-failure.md)
- Story: [Know whether this node can keep passwords](../stories/014-check-keychain-availability.md)
