# DNS approved OS 27 baseline

Approved in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580) against the [immutable migration review](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md).

[Phone](approved/iphone.png) · [iPad](approved/ipad.png) · [Review card](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/12-dns.png)

Source requirements were transferred from the [NeoC DNS vault](https://github.com/flying-dice/neoc/tree/ff2d6793/apps/dns/requirements). The archived VOS design remains for requirements traceability. The approved OS 27 pictures govern the port.

## Fleet browser window

The browser window follows the approved iPad split view and phone stack. The [Fleet story](../stories/016-fleet-dns.md) specifies browser access, saved records and settings, and the unavailable service state.

The window is a Svelte app on Framework7 Svelte with its iOS theme ([design note](003-framework7-svelte.md)). This replaces the shared Fleet UI Kit, following the product owner's stack choice of 14 December 2026. Following the [portfolio decisions of 12 December 2026](https://github.com/flying-dice/neocloud-apps/blob/main/design/2026-12-12-portfolio-decisions.md), the server's status sentence under Overview, the on/off switch, the not-answering warning with Retry, the container log and the Docker in use are built against a fixture provider that reports `server.supported` with `capabilities` (`control`, `log`, `docker`) and serves the approved card's data. The qualified provider reports none of these, so the release keeps the Service unavailable state in Overview and Log. The live wiring is tracked in [NEOC-616](https://flying-dice.atlassian.net/browse/NEOC-616).

### Design note: surfaces the card does not draw follow the prototype

The card draws Names only. Settings, the Add sheet, Overview and Log follow [the prototype](../prototype/Dns.swift). Settings is a list (Port, Upstream Servers and Log Every Question under Server; Docker and its image under Docker) beside the chosen setting's editor on the iPad and desktop, and a stack on the phone. Port, Upstream Servers and Docker each open their own screen with Save (Connect for Docker) in its bar and Revert under the field while it differs ([decision 008](../decisions/008-each-setting-is-saved-on-its-own.md)). The Add sheet is the prototype's: Cancel, New Name and Add in its bar, Name and Address on one island with the error or hint under it, then Every Name Under It. The name's detail follows the card, not the prototype's Record and The Server Answers groups.

### Colours

The card records the original teal treatment from 13 December. The [shared iOS controls](../index.md#shared-ios-controls) now use system blue throughout DNS. The server's dot beside "Answering on port 53" is the card's system green `#34c759`; dark mode uses the dark appearance of the same system green, `#30d158` (the card is light only). The sentence beside the dot is in the label colour, as on the card.

## Installed Fleet window

The captures show six saved test records from the real DNS app database. On the iPad, the sidebar and the selected record are visible together. The iPhone uses a navigation stack.

| Device | Light | Dark |
| --- | --- | --- |
| iPad | [Light window](images/dns-fleet-ipad-light.png) | [Dark window](images/dns-fleet-ipad-dark.png) |
| iPhone | [Light window](images/dns-fleet-iphone-light.png) | [Dark window](images/dns-fleet-iphone-dark.png) |

## Original Framework7 port verification

The package was deployed from its release-format archive to an isolated NeoCloud node. Chromium exercised the Framework7 9.4.0 window at 402 × 874 (3×) and 1032 × 1376 (2×), matching the original PNG dimensions.

[Compact web PNG](verification/iphone-web.png) · [iPad web PNG](verification/ipad-web.png)

- Verified valid IPv4 and canonical IPv6, rejection of malformed IPv4, case and trailing-dot normalization, duplicate refusal, persisted port/upstream settings and record deletion.
- Verified a scoped agent code can list/add/remove and cannot change settings.
- Loaded the six reserved test records from the approved picture through the real application API. Their deployment was only the scratch node.
- [Phone PNG diff](verification/iphone-diff.png) and [iPad PNG diff](verification/ipad-diff.png) compare equal-size native and Chromium images using Pixelmatch 7.1.0 at threshold 0.15. The differences were 3.35% and 2.00%, respectively. System status bars, typography, spacing and the genuine unavailable service state differ. This is verification of record browsing, not DNS serving.
