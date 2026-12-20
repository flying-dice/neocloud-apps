---
type: story
importance: "Should have"
---

# See changes made elsewhere

As a person who also uses the command line, I want the list to follow the machine, so that I never act on a stale picture.

## Acceptance criteria

- The list refreshes on its own at least every five seconds, when the host reports a change, and when the app reconnects.
- A refresh keeps the open service and any unsaved description edit.
- If the open service was removed elsewhere, the detail says “<name> is not there any more.” and does not recreate it.
- A service whose state changed elsewhere shows its new state at the next refresh.
