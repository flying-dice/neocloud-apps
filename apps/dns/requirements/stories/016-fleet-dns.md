---
type: story
importance: "Should have"
---

# Keep names and settings where no server can run

As the person who runs my home network, I want to keep my names and settings on a host that can't run the DNS server, so that they are ready when it can, and so that I am never misled into thinking it is answering.

## Acceptance criteria

- On a host with no DNS server to run, the person is told plainly that the server isn't available here, wherever its state or its log would be.
- The names and the port, upstream servers and logging can still be read and changed, and are kept.
- Opening the app at its bare address shows the names straight away, with no sign-in of its own.
- Agents can still list, add and remove names (stories 011 to 013); only a person changes the settings.

## Related

- Design: [DNS](../designs/001-dns.md)
- Design: [DNS API](../designs/002-dns-api.md)
