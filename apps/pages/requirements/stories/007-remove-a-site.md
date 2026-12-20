---
type: story
importance: "Must have"
---

# Remove a site

As a person using NeoCloud, I want to remove a site I no longer serve, so that it leaves the list.

## Acceptance criteria

- Before removing, the person is told the site will no longer be served and its folder is not touched, and is asked to
  confirm; cancelling is the safe default.
- Removing deletes only the site from Pages; the folder and its files are not changed.
- Removing the open site closes it; the server is rebuilt, or removed when no site is on.

## Related

- Story: [Remove a site as an agent](018-remove-a-site-as-an-agent.md)
- Design: [Pages](../designs/001-pages.md)
