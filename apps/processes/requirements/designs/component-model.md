# Processes component model

Follow [the scoped provider](../stories/017-inspect-a-scoped-neocloud-node.md). A reused PID does not identify the same process.

- **Atom** — `ProcessTile` renders an available symbol or the established fallback in rows and inspector headers.
- **Molecule** — `ProcessReadings` presents the supplied ordering, units, memory, scope and selected identity. Selection returns the exact row.
- **Screen** — `ProcessList` retains filtering, ordering, refresh and navigation. It derives the CPU heading from the complete reading, even when a filter narrows the rows.

Check **Scoped** and **Reused PID** in Storybook. Playwright verifies keyboard focus, accessible units, managed status, zero memory and selection by stable identity.

## Process inspector

ProcessOverview combines the identity, state chip, request buttons and result. ProcessDetail retains the live selection and calculates the restriction from the provider reading. The organism can only request a confirmation. The existing confirmation flow still checks identity and permission before sending anything.

The [overview checks](../../tests/ui/overview.spec.js) verify that the reason for each unavailable action is its accessible description, a departed process stays marked as quit, and an unsuccessful result stays visible. The managed Storybook example records confirmation requests locally.

See the [Phase 2 layout and interaction checks](phase-2.md).
