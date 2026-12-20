---
type: story
importance: "Must have"
---

# Use Pages on any NeoCloud node

As a person using NeoCloud, I want Pages to open on any node and tell me whether it can publish sites there, so that I
know what I can do before I try.

## Acceptance criteria

- Pages opens at its usual NeoCloud address, with everything it needs from its own package and nothing from another
  origin.
- On a node with no way to publish sites, the person is told hosting isn't available here and why, there are no sites,
  and nothing offers to add one.
- The person can tell what this node supports before they try something it doesn't.
- Pages' own health can be checked apart from the server's.
- Changes are accepted only from Pages itself: a request from another site is refused before anything changes. Agents
  keep needing their own credential.

## Related

- Story: [Recover from a failed load](015-recover-from-a-failed-load.md)
- Design: [Pages](../designs/001-pages.md)
- Design: [Pages API](../designs/002-pages-api.md)
