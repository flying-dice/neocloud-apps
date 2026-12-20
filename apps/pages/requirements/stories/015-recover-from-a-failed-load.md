---
type: story
importance: "Should have"
---

# Recover from a failed load

As a person using NeoCloud, I want to be told when Pages can't load, so that I can try again.

## Acceptance criteria

- When the node doesn't answer, the person is told Pages didn't load, why, and can try again in one step.
- Trying again loads again, and shows the sites once the node answers.
- When a later refresh fails, the last sites shown stay, and the person is told they may be out of date.
- Docker not answering is not a failed load: the sites are shown, and the server's state says so (see
  [Fix a server that is not serving](009-fix-a-server-that-is-not-serving.md)).

## Related

- Design: [Pages](../designs/001-pages.md)
