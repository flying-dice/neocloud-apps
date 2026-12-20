---
type: decision
decided_on: 2026-12-20
---

# A site is turned on or off from the list by swiping, and in the site by its switch

In the list, a swipe right on a site turns it on or off (a full swipe does it in one step), and a swipe left offers
Remove. The open site leads with its switch, named by the site.

## Rationale

A row that both opens a page and holds a switch doesn't exist in iOS 18 Settings: a switch row is not a link. The
options weighed:

| Option | Verdict |
| --- | --- |
| A switch in every row, the row opening nothing (Settings' switch rows) | Rejected: the site's page (addresses, folder, edit, remove) would need a second control. |
| A switch and a ⓘ in each row (Wi-Fi's networks have ⓘ, not a switch) | Rejected: no iOS 18 row has both; two targets in a 44 pt row. |
| Rows open the site; swipe actions for on/off and remove; the switch in the site | Chosen: one tap to the site, one swipe to switch, and the switch is always one tap away on iPad, where the site sits beside the list. Built. |

Swipe actions are how iOS 18 acts on a row without opening it (Mail, Messages); the shell has them (`nc-action
swipe`). Judgement: discoverability of a swipe is lower than a visible switch; the open site's switch covers anyone who
doesn't know it.

## Related

- Story: [Turn a site on or off](../stories/006-turn-a-site-on-or-off.md)
- Design: [Pages](../designs/001-pages.md)
