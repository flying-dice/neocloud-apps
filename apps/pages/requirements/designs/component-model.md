# Pages component model

[Hosting availability](../decisions/013-neocloud-hosting-availability.md) distinguishes an enabled site, a served address and an out-of-date reading.

- **Atom** — `SiteTile` uses the site's enabled state for its icon tone. The same tile appears in a row and the inspector.
- **Molecule** — `PublishedSites` displays the name, folder, reported address or status and a separate state. Read-only status cannot open the inspector or issue a change.
- **Screen** — `SiteList` supplies filtered sites, provider capabilities, selection, layout and pending changes. It retains loading, failure and retry.

**Hosted** and **Stale** exercise the [NeoCloud workspace](../stories/019-open-the-pages-workspace-on-neocloud.md) in Storybook. Playwright checks accessible state, focus, read-only controls and the stale address replacement.

## Site inspector

SiteOverview displays a site’s name, serving status, available addresses and folder. SiteDetail retains selection, provider permissions and the switch and edit actions. Both list and inspector rely on the provider address rules in site.js. A loopback port on a remote node is text with an explanation. An address on the current node or a published hostname can be opened separately.

[Inspector checks](../../tests/ui/overview.spec.js) examine the rendered links without opening them. The fixtures include a remote node, a local node, shared ports, a stale reading and a disabled site.

See the [Phase 2 layout and interaction checks](phase-2.md).
