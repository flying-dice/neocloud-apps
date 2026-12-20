---
type: story
importance: "Should have"
---

# See changes made elsewhere

As the person who runs my home network, I want the app to follow changes made by an agent, another window or Docker, so that I never act on a stale picture.

## Acceptance criteria

- A name added or removed by an agent or another window appears or goes within 2 seconds.
- A server that stops or restarts outside the app shows its new state, and any warning, within the same time.
- The app catches up by itself when it reconnects to the host.
- A name the person has open that is removed elsewhere is no longer shown as if it were held; the person is told it was removed.

## Related

- Design: [DNS](../designs/001-dns.md)
