---
type: story
importance: "Must have"
---

# Set the port for hostnames

As a person using NeoCloud, I want to choose the port that hostnames are served on, so that addresses can be plain
names.

## Acceptance criteria

- The person can read the current port for hostnames (80 unless changed), change it, and leave without changing it.
- Nothing is saved until the person asks, and they can't save a value that matches the saved port or isn't valid; what
  they typed and didn't save is not kept.
- The port is checked as it is typed, with the same sentence as a site's port.
- A port that is a site's own port is refused, naming the site ("Port 8081 is the own port of Blog.").
- Saving rebuilds the server, and every hostname's address shows the new port, or none when it is 80.
- No site can take the port for hostnames as its own.

## Related

- Story: [Open a site's address](003-open-a-sites-address.md)
- Decision: [Each setting is changed on its own page](../decisions/008-each-setting-is-changed-on-its-own-page.md)
- Design: [Pages](../designs/001-pages.md)
