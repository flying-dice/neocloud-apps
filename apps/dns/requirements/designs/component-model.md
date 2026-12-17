# DNS component model

[Browse names](../stories/003-browse-names.md) identifies an answer by both name and address.

- **Atom** — `RecordTile` uses the same exact-name or wildcard symbol in the list and the large inspector header.
- **Molecule** — `RecordList` renders ordered answer pairs, names and describes each link, and passes the complete key to its caller.
- **Screen** — `Names` owns search, loading and empty states. It passes the current selection, phone layout and navigation handler to the list.

In Storybook, open **Dual Stack** to verify that only the IPv6 answer is selected. **Phone** removes the current mark. The Playwright checks cover accessible names, descriptions, focus and record identity.

## Server controls

The Overview chooses the Docker connection form when the engine is unreachable. Otherwise it supplies the server snapshot, port, permission and operation state to ServerHealth. This organism combines the status sentence, decorative dot, optional switch and recovery warning. Overview retains navigation and all calls to the service.

[Server status](../stories/001-see-whether-the-server-is-answering.md) stays readable without colour. A [pending change](../stories/002-turn-the-server-on-and-off.md) disables the switch and hides Retry. [Recovery](../stories/006-recover-when-the-server-is-not-answering.md) reports the provider's reason when available. A read-only viewer sees the warning without any write controls. Test each state with the local Storybook fixtures and [Playwright](../../tests/ui/server-health.spec.js).

See the [Phase 2 layout and interaction checks](phase-2.md).
