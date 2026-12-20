---
type: story
importance: "Must have"
---

# Turn the server on and off

As the person who runs my home network, I want to turn the DNS server on and off, so that I can start answering names, or stop, without losing what I set up.

## Acceptance criteria

- Turning the server on makes it answer, and its state becomes "answering on port N".
- Turning it off stops it; the names, the settings and the chosen Docker are all as they were when it is turned on again.
- While the change is under way the person can see that it is under way, and cannot ask for another change until it ends.
- When Docker can't be reached, the person is told so instead of being offered to turn the server on, and is offered a way to choose a Docker (story 010).
- Turning the server off asks nothing first.

## Related

- Design: [DNS](../designs/001-dns.md)
