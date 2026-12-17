# Telemetry component model

[Operator logs](../decisions/012-show-qualified-operator-logs.md) identify a record by its writer and ID and show its timestamp in UTC.

- **Atom** — `LogTimestamp` presents the same instant as a short clock on the row and a full UTC time in the inspector.
- **Molecule** — `LogRecords` renders severity, message, writer and time. Its accessible controls pass the complete selected record to the caller.
- **Screen** — `ListPane` owns search, level, writer, refresh feedback and selection. It provides the already filtered logs.

In Storybook **Multiple Writers** gives two apps the same log ID. Verify only the correct writer is selected. Playwright checks the linked row descriptions and the UTC date change.

## Log inspector

LogDetail resolves the selected writer and record, handles missing records and requests navigation. LogInspector composes the UTC timestamp, message, details and trace action. The provider must offer trace reads before the inspector shows a trace identifier or action. A missing trace and an unsuccessful navigation have separate explanations.

The [inspector checks](../../tests/ui/inspector.spec.js) exercise linked, unlinked, log-only and unavailable traces with synthetic records. The Storybook action returns the original record to its caller.

See the [Phase 2 layout and interaction checks](phase-2.md).
