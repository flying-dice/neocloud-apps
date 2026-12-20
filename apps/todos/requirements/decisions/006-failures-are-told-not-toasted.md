---
type: decision
decided_on: 2026-12-20
---

# A failed change is told in an alert

When a change doesn't go through, an alert says so in one sentence and offers Try Again and OK (which reloads the todos
as the node has them). When the todos can't be loaded at all, the page says so in place of the list, with Try Again.

## Rationale

Style guide rule 18: an alert when the person must know or decide something, and no banners or toasts. A failed save
is both: the person must know, and decide whether to send it again. The earlier design's banner above the list is
replaced. Chats and Assistants say a load failure the same way ("… Didn't Load", Try Again).

## Related

- Story: [Know when a change didn't go through](../stories/009-recover-from-a-failure.md)
