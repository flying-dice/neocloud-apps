---
type: design
---

# Services NeoCloud migration

![Approved Services design on iPhone and iPad](images/approved-os27.png)

This is the Services comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Fleet release

The Fleet release used the approved browse, filter and service detail layout with Fleet's pinned UIKit bundle. The Framework7 build keeps that layout. Its three columns collapse to an overlay filter panel at medium widths and a stack on phones. State text, grouped information and responsive navigation carry over from the design. The card draws no refresh control, so, following the portfolio decision on [a function the card does not draw](https://github.com/flying-dice/neocloud-apps/blob/main/design/2026-12-12-portfolio-decisions.md#a-function-the-card-does-not-draw), the list has no Refresh button: it refreshes on its own every five seconds, when the window becomes visible again and when the connection returns ([story 011](../stories/011-see-changes-made-elsewhere.md)), and a stale or failed reading offers Try Again.

An operator-installed, authenticated loopback provider returns status for approved systemd units or Windows SCM services using the operator's current identity. Unit errors remain visible beside successful readings. The app reads one unit when opening its details. A missing provider or an unavailable service manager yields a distinct No Service Manager view with the provider's reason and a retry. Only the browser read surface is in the Fleet release. Service actions, registration, edits, full host enumeration and an agent operation remain outside this release.

The provider supports load and activity status, start mode, description, process ID, and, on Windows, exit code. Settings and Definition values the provider did not report say Not Available. Deployment requires the dedicated loopback endpoint and provider bearer credential.

The window was first built as a Svelte app on the shared Fleet UI Kit. It now runs on Framework7 Svelte with the iOS theme, which supersedes the Fleet UI Kit requirement ([Framework7 design note](004-framework7-svelte.md)). The layout, states and scope below are unchanged. Following the [portfolio decisions of 12 December 2026](https://github.com/flying-dice/neocloud-apps/blob/main/design/2026-12-12-portfolio-decisions.md), Start, Stop and Restart, the Start Automatically switch, the Restart Policy menu, the editable description and the Definition values are built against a fixture provider that reports `manager.capabilities` (`control`, `configure`) and those fields. The qualified provider reports neither, so the release keeps the read-only view, Not Available values and the note that the service manager does not change these settings. The live wiring is tracked in [NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614).

The following captures of the Fleet build show the approved Windows SCM services on a disposable NeoCloud node running sealed revision `f500957a53278bef`.

| Appearance | iPad | iPhone |
| --- | --- | --- |
| Light | [Service list and inspector](images/services-fleet-ipad-light.png) | [Service list](images/services-fleet-iphone-light.png) |
| Dark | [Service list and inspector](images/services-fleet-ipad-dark.png) | [Service list](images/services-fleet-iphone-dark.png) |

## Related

- [Product requirements](../index.md)
- [Fleet acceptance criteria](../stories/015-inspect-approved-services-in-neocloud.md)
- [Recovery story](../stories/012-recover-when-nothing-loads.md)
- [Services on Framework7 Svelte](004-framework7-svelte.md)
