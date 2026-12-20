---
type: story
importance: "Must have"
---

# Edit a site

As a person using NeoCloud, I want to change a site's name, folder, port or hostnames, so that I can correct it without
removing it and adding it again.

## Acceptance criteria

- The person starts from the site's current values, and can't save until something differs from them.
- A site's own port and hostnames never clash with themselves.
- The same refusals as adding apply, in the same words.
- Saving doesn't change whether the site is on, and rebuilds the server.
- The site stays the same site: it stays open, and choosing it again shows the changed values.

## Related

- Story: [Add a site](004-add-a-site.md)
- Story: [Keep or discard unsaved changes](008-keep-or-discard-unsaved-changes.md)
- Design: [Pages](../designs/001-pages.md)
