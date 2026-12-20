---
type: decision
decided_on: 2026-12-20
---

# Each setting is kept only when saved

The port, the upstream servers and the Docker are each changed on a page of their own and kept only when the person
saves (Connect for the Docker). Save is unavailable until the value is valid and different. Going back without saving
leaves the saved value; there is no separate Revert. On iPhone saving returns to the DNS page, where the row shows the
new value; on iPad the DNS page is beside the page (decision 005), so the page stays open and the row changes there. Logging every question is a switch and changes at once.

## Rationale

A setting the server is made again for should not change on every keystroke, and each must be saveable on its own
(story 007). A page per setting with Save in the bar's trailing place is how the house places a page's one action
(rule 4), and leaving a page is how iOS 18 abandons an edit, so a Revert would be a second way to do the same. The
upstream servers are edited as a list of addresses, each removable, with Add Server beneath, as iOS 18 lists DNS
servers in Wi-Fi's Configure DNS (Judgement: Wi-Fi isn't in the simulator's Settings, so this is from the platform's
documented layout, not measured).

## Related

- Story: [Change the port, upstream servers and logging](../stories/007-change-the-port-upstream-servers-and-logging.md)
- Story: [Choose which Docker runs the server](../stories/010-choose-which-docker-runs-the-server.md)
- Design: [DNS](../designs/001-dns.md)
