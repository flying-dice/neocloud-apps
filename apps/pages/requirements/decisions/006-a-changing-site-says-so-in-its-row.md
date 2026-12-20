---
type: decision
decided_on: 2026-12-20
---

# A site that is changing says so in its own row

While a site is being turned on or off, a spinner stands in place of its tile and its second line says "Turning Off…"
or "Turning On…". The status row above says the server is restarting and names the change ("Restarting", "Turning off
Blog"). Add Site, every row's swipe actions, and the open site's switch, Edit and Remove Site are unavailable until the
change is made. In the open site, the switch shows where it is going, dimmed, with the tile's spinner beside the name
and "Turning off Blog…" under it.

## Rationale

Story 006 asks that the person can tell which site is changing, and that no other change can start. Before this, the
only sign was the status row's "Restarting" while every site that was on said "Not served yet": nothing named the site
that changed.

| Option | Verdict |
| --- | --- |
| A spinner in place of the tile, and the line says which way (built) | Chosen: the change shows where the person acted, in words as well as motion. Judgement, from iOS 18 Settings' Wi-Fi, which puts a spinner where a network's tick goes while it joins (not reproducible on the simulator, which has no Wi-Fi list). |
| A spinner in place of the chevron (the first build) | Rejected: easy to miss at the row's far end, and the line still said "Off" or an address, so the words didn't say it. |
| Only the status row names the site | Rejected: on iPhone, a long list can scroll the status out of view; the row is where the person swiped. |

The other sites that are on keep saying "Not served yet" while the server is rebuilt: story 001 asks that no site
claims to be served while it restarts, and the changing row still stands out (a spinner, not a tile, and its own
words).

**Measured** on iOS 18.6 (`changing`, `changing-site`, both devices): the row reads "Blog, Turning Off…", the status
"Restarting, Turning off Blog", and Add Site is disabled in the spec. `-selftest` checks the rules (the row's words, the
status naming the site, a second change refused, "Off" once made).

## Related

- Story: [Turn a site on or off](../stories/006-turn-a-site-on-or-off.md)
- Story: [See what the server is doing](../stories/001-see-what-the-server-is-doing.md)
- Decision: [A site is turned on or off from the list by swiping](005-turn-on-or-off-from-the-list-by-swiping.md)
- Decision: [The server is one container, rebuilt on every change](002-one-server-rebuilt-on-every-change.md)
- Design: [Pages](../designs/001-pages.md)
