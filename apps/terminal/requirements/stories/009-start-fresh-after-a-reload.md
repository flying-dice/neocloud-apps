---
type: story
importance: "Should have"
---

# Start fresh after a reload

As a person who reloads the app, I want a clean, working terminal, so that a stale session never confuses me.

## Acceptance criteria

- Reloading Terminal starts one new session with no earlier output.
- The sessions held before the reload end when the old page goes, and at the latest after 3 minutes without word from them.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Leave no shells behind](008-leave-no-shells-behind.md)
