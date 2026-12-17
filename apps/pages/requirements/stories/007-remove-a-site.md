---
type: story
importance: "Must have"
---

# Remove a site

As a person using VOS, I want to remove a site I no longer serve, so that it leaves the list.

## Acceptance criteria

- Remove Site is in the site's detail with the footer "The site is no longer served. Its folder is not touched."
- It asks first, with an alert whose Cancel leads and whose Remove is red and trails.
- Removing deletes only the site from this app; the folder and its files are not changed.
- Removing the open site closes its detail; the server is rebuilt, or removed when no site is on.
