---
type: design
---

# Pages API

The operations agents use ([decision 001](../decisions/001-agents-list-add-and-remove.md)). They never edit a site, turn
one on or off, or change the port for hostnames or the Docker. Their refusals are the person's, word for word. A Docker
problem never fails a call: it is in the server's `problem`.

## API proposal

Types:

- **Server:** `{ state: "absent" | "running" | "restarting" | "stopped", sharedPort: number, problem: string | null }`
- **Site:** `{ name: string, folder: string, port: number /* 0: none */, hostnames: string[], enabled: boolean, problem: string | null /* when on and its folder is missing */ }`

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_sites` | `{}` | `{ server, sites }`, sites in order of name; e.g. `{ server: { state: "running", sharedPort: 80, problem: null }, sites: [{ name: "Blog", folder: "/Users/me/Sites/blog", port: 8081, hostnames: ["blog.home"], enabled: true, problem: null }] }` | Never because of Docker. |
| `add_site` | `{ name: "Notes", folder: "/Users/me/Sites/notes", port: 8095, hostnames: ["notes.home"] }` (port and hostnames optional, one of them needed) | `{ added: true, server }`; the site is on; it is served once `server.state` is `running` | "Give the site a name.", "Give the full path of the folder.", "A site needs a port, a hostname, or both.", and every refusal of [Add a site](../stories/004-add-a-site.md), e.g. "Port 8081 is the own port of Blog.", "The folder is not there." |
| `remove_site` | `{ name: "Notes" }` | `{ removed: 1, server }`, every site with exactly that name; folders untouched | "There is no such site." |

## Related

- Story: [List sites as an agent](../stories/016-list-sites-as-an-agent.md)
- Story: [Add a site as an agent](../stories/017-add-a-site-as-an-agent.md)
- Story: [Remove a site as an agent](../stories/018-remove-a-site-as-an-agent.md)
- Story: [Use Pages on any NeoCloud node](../stories/019-open-the-pages-workspace-on-neocloud.md)
- Decision: [Agents list, add and remove sites, nothing more](../decisions/001-agents-list-add-and-remove.md)
