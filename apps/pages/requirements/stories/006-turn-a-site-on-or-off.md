---
type: story
importance: "Must have"
---

# Turn a site on or off

As a person using NeoCloud, I want to switch a site on or off, so that I can stop serving something without losing its
setup.

## Acceptance criteria

- Turning a site on or off takes one step, asks nothing first, and can be done from the list of sites without opening
  the site, or from the open site.
- Assistive technology names the site being turned on or off.
- While the change is made, the person can tell which site is changing, and no other change can be started.
- Turning the last site off removes the server; the sites are kept, and the person is told every site is off.
- Turning a site on again starts the server.

## Related

- Story: [See what the server is doing](001-see-what-the-server-is-doing.md)
- Design: [Pages](../designs/001-pages.md)
- Decision: [The server is one container, rebuilt on every change](../decisions/002-one-server-rebuilt-on-every-change.md)
- Decision: [A site is turned on or off from the list by swiping](../decisions/005-turn-on-or-off-from-the-list-by-swiping.md)
- Decision: [A site that is changing says so in its own row](../decisions/006-a-changing-site-says-so-in-its-row.md)
