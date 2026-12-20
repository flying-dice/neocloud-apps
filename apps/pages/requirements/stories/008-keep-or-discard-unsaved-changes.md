---
type: story
importance: "Should have"
---

# Keep or discard unsaved changes

As a person using NeoCloud, I want to be asked before I lose what I typed, so that cancelling doesn't throw away work by
accident.

## Acceptance criteria

- Cancelling a site with nothing changed from where it started closes it at once.
- With something changed, the person chooses between discarding the changes and going on editing; going on editing is
  what an accidental dismissal (Escape, a tap outside) does.
- Putting every value back as it started counts as nothing changed.

## Related

- Story: [Add a site](004-add-a-site.md)
- Story: [Edit a site](005-edit-a-site.md)
- Design: [Pages](../designs/001-pages.md)
