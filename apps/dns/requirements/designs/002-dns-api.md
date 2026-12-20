---
type: design
---

# DNS API

The operations agents and the app use. Narrow on purpose: an agent can read the server and change names, never the
settings or the Docker in use, and nothing turns the server on or off for it.

## API proposal

**Types.**

- `Record`: `{ name, address, subdomains }`: the name in its one spelling (decision 004), the address in its one
  spelling, and whether it also answers for every name under it.
- `Server`: `{ enabled, state, port, current, docker, problem }`: `state` is `running`, `stopped`, `restarting` or
  `absent`; `current` is false while it runs with older settings; `docker` is false when Docker can't be reached;
  `problem` is Docker's own words, or null.
- `Board`: `{ server, upstream, records }`, the records sorted by name (natural number order) then address.

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| List (story 011) | none | `Board`. Example: `{ server: { enabled: true, state: "running", port: 53, current: true, docker: true, problem: null }, upstream: ["1.1.1.1"], records: [{ name: "nas.home", address: "192.168.1.10", subdomains: false }] }` | The node doesn't answer |
| Add (story 012) | `{ name: "NAS.home.", address: "fd00:0:0:0:0:0:0:10", subdomains?: false }` | `201 { name: "nas.home", address: "fd00::10", subdomains: false, server }` | `422` "Only letters, digits, hyphens and dots, like nas.home." · "Not an IP address. Use one like 192.168.1.10 or fd00::10." · `409` "nas.home already answers with fd00::10." · `409` "The server holds 500 names. Delete one to add another." |
| Remove (story 013) | `name`, optional `address` | `{ removed: 2, server }` | `404` "There is no such record." · `422` as Add |

The person's window uses the same operations, plus the settings (port, upstream servers, logging, Docker) and turning
the server on and off, which agents don't have. Events: the window hears of a change by any of them within 2 seconds
(story 015).

## Related

- Story: [List names as an agent](../stories/011-list-names-as-an-agent.md)
- Story: [Add a name as an agent](../stories/012-add-a-name-as-an-agent.md)
- Story: [Remove a name as an agent](../stories/013-remove-a-name-as-an-agent.md)
- Story: [Keep names and settings where no server can run](../stories/016-fleet-dns.md)
- Decision: [Names and addresses have one spelling](../decisions/004-names-and-addresses-have-one-spelling.md)
- Design: [DNS](001-dns.md)
