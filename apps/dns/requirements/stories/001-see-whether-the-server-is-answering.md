---
type: story
importance: "Must have"
---

# See whether the server is answering

As the person who runs my home network, I want to see at a glance whether the DNS server is answering and on which port, so that I know my machines can find each other.

## Acceptance criteria

- The person can tell which of these the server is: off, turning on, turning off, answering on port N, running with older settings, restarting, not running, or unable to reach Docker.
- The state is said in words; colour may add to it but is never the only way to tell.
- The state is at most one step from wherever the person is in the app, and is beside the means of turning the server on and off.
- A change made outside the app (by an agent, another window or Docker) shows within 2 seconds of the app hearing of it (story 015).

## Related

- Design: [DNS](../designs/001-dns.md)
- Decision: [The app is laid out as Settings, with the names as Notes' list and item](../decisions/002-laid-out-as-settings-with-names-as-notes.md)
- Decision: [Proposals for showing the server's state, awaiting the product owner](../decisions/006-proposals-for-the-server-state-awaiting-the-product-owner.md)
