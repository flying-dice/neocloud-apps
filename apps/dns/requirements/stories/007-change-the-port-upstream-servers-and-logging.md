---
type: story
importance: "Must have"
---

# Change the port, upstream servers and logging

As the person who runs my home network, I want to choose the port, the upstream servers and whether every question is logged, so that the server fits my network.

## Acceptance criteria

- The person can see the port, the upstream servers, whether every question is logged, and the Docker in use, each with its current value.
- The port is a whole number from 1 to 65535; anything else is answered with "A number from 1 to 65535." and can't be saved.
- Upstream servers are IPv4 and IPv6 addresses, at most 8, kept in the order given, a repeat counted once; an entry that is not an address is named in the sentence that refuses it ("Not an IP address: dns.google.").
- No upstream servers is allowed, and the person is told that then only their own names are answered.
- The port and the upstream servers are each saved on their own, only when the person saves, and only once the value is valid and different. Leaving without saving keeps the saved value.
- Whether every question is logged changes at once, with nothing to save, and is off at first.
- A change made while the server is on makes the server run on the new settings: its state reads "running with older settings" until Docker has made it again, then "answering".
- The new value shows where the setting is listed once saved; nothing else confirms it.

## Open questions

- How long the server may take to be made again before the person is told it failed.

## Related

- Design: [DNS](../designs/001-dns.md)
- Decision: [Each setting is kept only when saved](../decisions/003-each-setting-is-kept-only-when-saved.md)
