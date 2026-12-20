---
type: story
importance: "Should have"
---

# See changes made elsewhere

As a person who also uses the command line, I want the list to follow the machine, so that I never act on a stale picture.

## Acceptance criteria

- The services refresh on their own at least every five seconds, when the host reports a change, and when the app reconnects.
- A refresh keeps the open service, the narrowing, the search and any description being typed.
- If the open service was removed elsewhere, the person is told "<name> is not there any more.", and it is not recreated.
- A service whose state changed elsewhere shows its new state at the next refresh.
- When a refresh fails, the last readings stay, and the person can tell how old they are and that Services keeps trying.

## Related

- Design: [Services](../designs/001-services.md)
