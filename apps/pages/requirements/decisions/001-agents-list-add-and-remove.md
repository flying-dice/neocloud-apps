---
type: decision
decided_on: 2026-12-20
---

# Agents list, add and remove sites, nothing more

Agents get three operations: list the sites and the server, add a site, and remove sites by name. They don't edit a
site, turn one on or off, set the port for hostnames or choose the Docker.

## Rationale

An agent's job is to publish what it made and take it down again; everything else changes how the person's network
is served and stays with the person. The operations keep the person's own refusals, word for word, so an agent can
pass them on. A Docker problem never fails an agent's call: it is reported in the server's state, as the person sees it.
Recorded from the vault's earlier stories (016–018), which already said this.

## Related

- Story: [List sites as an agent](../stories/016-list-sites-as-an-agent.md)
- Story: [Add a site as an agent](../stories/017-add-a-site-as-an-agent.md)
- Story: [Remove a site as an agent](../stories/018-remove-a-site-as-an-agent.md)
- Design: [Pages API](../designs/002-pages-api.md)
