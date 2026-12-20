---
type: decision
decided_on: 2026-12-20
---

# Folders are checked only on this machine's Docker

Pages checks that a site's folder exists, and is a folder, only when the server runs on this machine's Docker. With
another machine's Docker, folders are taken as given.

## Rationale

Pages can see this machine's disk, not another machine's. Checking where it can gives the person a plain reason ("The
folder is not there.") instead of a server that serves nothing; not checking elsewhere avoids refusing a folder that
exists on the machine that serves it. Recorded from the vault's earlier stories (004, 010).

## Related

- Story: [Add a site](../stories/004-add-a-site.md)
- Story: [Know when a folder is missing](../stories/010-know-when-a-folder-is-missing.md)
- Story: [Choose which Docker](../stories/012-choose-which-docker.md)
