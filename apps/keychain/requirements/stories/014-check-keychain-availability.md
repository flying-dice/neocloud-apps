---
type: story
importance: "Must have"
status: "IMPLEMENTED"
---

# Check Keychain availability on NeoCloud

As a person opening Keychain on a NeoCloud node, I want to know whether the node can access its credential store and how to recover if the check fails.

## Acceptance criteria

- At `/apps/keychain` and `/apps/keychain/`, the browser opens the Keychain window, loads bundled assets within the app mount and makes one GET to its `api/health`. The window shows a readable checking state before the JavaScript starts and while the check is pending.
- A healthy response with `credential_access: false` and a nonempty reason displays “Keychain unavailable” with that reason. Both published GET endpoints, `api/health` and `api/capabilities`, report the unavailable capability with no credential information. Credential routes remain absent, and no credential permissions, browser storage, item counts, credential samples or credential controls are introduced.
- A failed, offline, timed-out, malformed or unsupported health response displays “Couldn’t check Keychain” and a Retry button. Retry starts a fresh health check, keeps focus visible for keyboard users and announces the outcome. A check in flight cannot be submitted again.
- At 1032 CSS pixels wide, the iPad layout follows the approved Library, All Items and detail pane placement, with the unavailable state in the detail pane. At 700–899 CSS pixels the Library can be opened from the toolbar while the other panes stay side by side. Below 700 pixels the iPhone layout starts in All Items and uses a toolbar button to enter the Library and a back button or Escape to return. Unavailable controls shown in the approved available-state reference are omitted.
- At 402 and down to 360 CSS pixels wide, the window reflows without horizontal overflow. Light and dark follow the system preference. Active controls are at least 44 × 44 CSS pixels and operable by touch and keyboard, with accessible names, visible focus and live status feedback.
- The release archive is reproducibly built with the published NeoCloud CLI and the pinned Framework7 stack and contains the served assets and manifest. The deployed package works with the existing HTTP API and registry permissions.

## Verification

On the Fleet UI Kit build, Chromium and WebKit exercised the sealed app’s availability states, both mount URLs, keyboard and touch recovery, and the three layouts in light and dark. Independent scratch-node checks confirmed both GET endpoints, absent credential routes and that the node served the archive’s bundled assets. Two builds with the pinned toolkit and published CLI produced identical source and sealed archives. The Framework7 build’s browser, reproducibility and preview evidence is on its merge request ([!7](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-keychain/-/merge_requests/7)); its scratch-node check is still to run.

## Related

- [Approved OS 27 design](../designs/approved.md)
- [Recover from a failure](010-recover-from-a-failure.md)
- [Three columns that collapse to a stack](../decisions/006-three-columns-that-collapse-to-a-stack.md)
