---
type: story
importance: "Must have"
---

# Open a site's address

As a person using NeoCloud, I want to open a site from Pages, so that I can check it without typing its address.

## Acceptance criteria

- A site shows every address it is reached at: this machine and the site's own port when it has one, then each of its
  hostnames.
- A hostname's address carries the port for hostnames, and leaves it out when that port is 80.
- Choosing an address opens it in the browser, over http, in one step.
- A site always has at least one address (see [Add a site](004-add-a-site.md)).
- When the site is off, the person is told its addresses work once it is on.

## Related

- Story: [Set the port for hostnames](011-set-the-port-for-hostnames.md)
- Design: [Pages](../designs/001-pages.md)
