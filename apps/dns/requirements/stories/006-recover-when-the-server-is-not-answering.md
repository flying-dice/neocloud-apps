---
type: story
importance: "Must have"
---

# Recover when the server is not answering

As the person who runs my home network, I want to be told when the server is wanted on but is not answering, why, and to be able to try again, so that I don't find out from a machine that can't resolve.

## Acceptance criteria

- When the server is on but not answering, the person is told which: it isn't running, it is running with older settings, or it keeps restarting; and why.
- The why is Docker's own words when it gave any (for example that the port is taken), otherwise one of: "Its container was made before the last change.", "Its log says why.", "Its container stopped."
- The person can try again in one step: the server is made again and started; on success the warning goes and the state is "answering on port N".
- Nothing the person set up is lost or turned off by a failure.
- No warning is given while the server is off or while a change is under way.

## Related

- Design: [DNS](../designs/001-dns.md)
- Decision: [Proposals for showing the server's state, awaiting the product owner](../decisions/006-proposals-for-the-server-state-awaiting-the-product-owner.md)
