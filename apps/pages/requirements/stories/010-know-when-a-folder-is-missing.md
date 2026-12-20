---
type: story
importance: "Must have"
---

# Know when a folder is missing

As a person using NeoCloud, I want to see which sites have lost their folder, so that I know why a site isn't served.

## Acceptance criteria

- A site that is on but whose folder is missing, or is a file, is marked among the sites, with the reason, and the mark
  doesn't rely on colour alone.
- Opening it says why it isn't served, and that it is served again once the folder is back.
- The site isn't counted as served, and other sites keep being served.
- A site that is off isn't marked, because nothing is expected of it.
- Folders are checked only when the server runs on this machine's Docker.

## Related

- Design: [Pages](../designs/001-pages.md)
- Decision: [Folders are checked only on this machine's Docker](../decisions/004-folders-checked-only-on-this-machine.md)
