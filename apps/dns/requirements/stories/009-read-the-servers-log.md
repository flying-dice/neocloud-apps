---
type: story
importance: "Should have"
---

# Read the server's log

As the person who runs my home network, I want to read what the server says, so that I can work out why a name doesn't resolve.

## Acceptance criteria

- The person can read the server's own lines and copy any of them.
- With every question logged, each question the server was asked and its answer is there; otherwise only the server's start-up lines are.
- While the server runs, new lines appear within 2 seconds. Before the server has ever run, the person is told it writes there once it is turned on.
- The log can't be cleared or changed from the app.

## Related

- Design: [DNS](../designs/001-dns.md)
