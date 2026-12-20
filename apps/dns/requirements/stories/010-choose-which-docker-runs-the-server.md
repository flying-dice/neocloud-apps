---
type: story
importance: "Should have"
---

# Choose which Docker runs the server

As the person who runs my home network, I want to say which Docker runs the server, and to be told plainly when Docker can't be reached, so that I can fix it without losing my names.

## Acceptance criteria

- When Docker can't be reached, the person is told so, and that their names and settings are kept, and is offered a way to choose a Docker; the log says the same.
- Names and settings can still be read and changed when Docker can't be reached.
- The person can see which Docker is in use (this machine, or an address), whether it answers, its version and the server's image, and can give another; giving none means this machine.
- An address that can't be a Docker address is refused with "The address is not one Docker can be reached at." and can't be used until it is changed.
- Once connected, the Docker now in use is named where the setting is listed.

## Related

- Design: [DNS](../designs/001-dns.md)
