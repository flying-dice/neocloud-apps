---
type: decision
decided_on: 2026-12-20
---

# The server is one container, rebuilt on every change

Every site is served by one web server container on the chosen Docker. Any change (a site added, edited, removed,
turned on or off, the port for hostnames, the Docker) rebuilds it; when no site is on, it is removed.

## Rationale

One container is one thing for the person to understand and for Pages to report: one state, one log, one place to try
again. Rebuilding on every change keeps what runs equal to what is configured, so "running with older settings" is a
fault to report, not a normal state. The cost is a few seconds without service on each change, which the status says
("Restarting"). Recorded from the vault's earlier stories (001, 006, 009, 012).

## Related

- Story: [See what the server is doing](../stories/001-see-what-the-server-is-doing.md)
- Story: [Turn a site on or off](../stories/006-turn-a-site-on-or-off.md)
- Story: [Fix a server that is not serving](../stories/009-fix-a-server-that-is-not-serving.md)
- Story: [Choose which Docker](../stories/012-choose-which-docker.md)
