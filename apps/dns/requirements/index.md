---
type: requirements-index
status: "DRAFT"
---

# DNS product requirements

DNS runs the name server for a home network on NeoCloud: the names the network's machines are reached by, each with
its address, and the server that answers for them. It is for the person who runs the network, on an iPhone or an iPad,
and for agents that start machines and need them reachable by name.

## Objective

Every machine on the network can be reached by a name the person chose, and the person always knows whether the
server is answering and, when it isn't, why and what to do.

## Stories

- [See whether the server is answering](stories/001-see-whether-the-server-is-answering.md) (Must have)
- [Turn the server on and off](stories/002-turn-the-server-on-and-off.md) (Must have)
- [Browse names](stories/003-browse-names.md) (Must have)
- [Add a name](stories/004-add-a-name.md) (Must have)
- [Delete a name](stories/005-delete-a-name.md) (Must have)
- [Recover when the server is not answering](stories/006-recover-when-the-server-is-not-answering.md) (Must have)
- [Change the port, upstream servers and logging](stories/007-change-the-port-upstream-servers-and-logging.md) (Must have)
- [Keep or discard unsaved typing](stories/008-keep-or-discard-unsaved-typing.md) (Should have)
- [Read the server's log](stories/009-read-the-servers-log.md) (Should have)
- [Choose which Docker runs the server](stories/010-choose-which-docker-runs-the-server.md) (Should have)
- [List names as an agent](stories/011-list-names-as-an-agent.md) (Must have)
- [Add a name as an agent](stories/012-add-a-name-as-an-agent.md) (Must have)
- [Remove a name as an agent](stories/013-remove-a-name-as-an-agent.md) (Must have)
- [Find a name](stories/014-find-a-name.md) (Could have)
- [See changes made elsewhere](stories/015-see-changes-made-elsewhere.md) (Should have)
- [Keep names and settings where no server can run](stories/016-fleet-dns.md) (Should have)

## Designs

- [DNS](designs/001-dns.md): every screen, iPhone and iPad, light and dark; the prototype's handover.
- [DNS API](designs/002-dns-api.md): the operations for agents and the app.

## Decisions

- [No passing confirmations](decisions/001-no-passing-confirmations.md)
- [The app is laid out as Settings, with the names as Notes' list and item](decisions/002-laid-out-as-settings-with-names-as-notes.md)
- [Each setting is kept only when saved](decisions/003-each-setting-is-kept-only-when-saved.md)
- [Names and addresses have one spelling](decisions/004-names-and-addresses-have-one-spelling.md)
- [On iPad, Names is laid out as Notes and the other pages as Settings](decisions/005-ipad-names-as-notes-pages-as-settings.md)
- [Proposals for showing the server's state, awaiting the product owner](decisions/006-proposals-for-the-server-state-awaiting-the-product-owner.md)

## Non-functional requirements

- **Responsiveness:** a name added, deleted or found shows within about a third of a second of the person's action; a
  change made elsewhere within 2 seconds of the app hearing of it.
- **Sizes:** works on an iPhone (402 × 874 points) and an iPad (810 × 1080 portrait and landscape), and in any window
  narrower than two columns as on the iPhone.
- **Light and dark:** both, following the system, switched live.
- **Accessibility:** every state readable in words; targets at least 44 points; text contrast at least 4.5:1 where
  the platform's colours allow (see the design's known limits); every action reachable with a hardware keyboard.
- **Scale:** at most 500 names and addresses, and 8 upstream servers.
- **Offline:** when the node doesn't answer, the person is told and can try again; nothing typed is lost by it.

## Assumptions

- One DNS server per NeoCloud host, run by Docker on that host or a Docker the person names.
- The network's machines are pointed at the server by the person (DHCP or by hand); the app doesn't do that.
- The server answers A and AAAA queries for its names, and forwards the rest to the upstream servers.

## Out of scope

- Record types other than A and AAAA (CNAME, MX, TXT), zones and DNSSEC.
- Pointing the network's machines at the server.
- Clearing or exporting the log.

## Open questions

- **The first screen on iPhone:** Names, with the server's state one step back (as designed, decision 002), or the
  DNS page first so the state is at a glance?
- **The server's state on Names (decision 006):** the problem as Names' first row is built as a proposal; the product
  owner decides it, or the quieter count-line alternative, before the web build of Names.
- **Shared proposals (decision 006):** a status dot on `nc-row`, and a documented problem group on a Settings page, for
  DNS, Containers, Services and Processes alike.
- **Independent review:** a senior UX designer reviewed the first version; this version answers each finding (the
  design's Independent review). A second look at the fixes is owed before approval.
- **Light-mode contrast:** iOS 18's red, blue and secondary grey are below 4.5:1 for body text; accept as the
  platform's, or ask the kit for darker variants?
- **Remake time:** how long the server may take to be made again with new settings before it counts as failed
  (story 007).

## Reference links

- The house style: `packages/shell/STYLE-GUIDE.md`
- The prototype: `requirements/prototype/` (`project.yml`, `Sources/`, `spec/screens.json`)
- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
