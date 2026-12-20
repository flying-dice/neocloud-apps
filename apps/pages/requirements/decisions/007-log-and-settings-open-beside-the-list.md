---
type: decision
decided_on: 2026-12-20
---

# On iPad, Log and Settings open beside the list

On iPad, choosing Log or Settings from the places opens it in the item column, the rightmost, beside the list of sites.
The list stays as it was (the last place of sites chosen, All Sites at first), with no site highlighted. The page's bar
has the expand arrows at its leading edge, as an open site's does, so the log can fill the window; Add Site stays
outermost at the trailing edge (STYLE-GUIDE rule 20). Opening a site from the list puts the site in the item column in
their place. On iPhone, Log and Settings push from the places, as before.

## Rationale

The first design put Log and Settings in the middle column, in place of the list, while the item column still said
"No Site Open: Choose a site from the list." No list was on screen, so the sentence was false, and the log, a page of
text people read, was squeezed into about 375 pt of the iPad (7th generation)'s 810 pt beside 435 pt of empty column.

| Option | Verdict |
| --- | --- |
| In the item column, beside the list (built) | Chosen: as iOS 18 Settings on iPad, where a page chosen from the sidebar opens in the detail column (**Measured** on the iPad simulator, iOS 18.6: General opens on the right, the sidebar stays). The list is still there, so nothing points at something missing; the expand arrows give the log the whole 810 pt. |
| In the middle column, with the item column saying something else | Rejected: the log stays at 375 pt and wraps every line, and an empty column beside a page of settings says nothing useful. |

**Measured** from the specs (`log`, `log-failed`, `log-empty`, `settings`, iPad): the item column is 435 pt wide (was
375 pt in the middle), and the expanded log 810 pt (`screens/ipad-log-expanded.png`), where each access-log line fits on
one or two lines instead of two or three.

A page pushed from Settings (the port, the Docker) is an editor with Save in its bar, as the site's form is: it shows
its back button and Save, not the expand arrows or Add Site.

## Related

- Story: [Read the server's log](../stories/013-read-the-servers-log.md)
- Story: [Set the port for hostnames](../stories/011-set-the-port-for-hostnames.md)
- Story: [Choose which Docker](../stories/012-choose-which-docker.md)
- Decision: [Each setting is changed on its own page](008-each-setting-is-changed-on-its-own-page.md)
- Design: [Pages](../designs/001-pages.md)
