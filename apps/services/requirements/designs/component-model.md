# Services component model

[Approved service inspection](../stories/015-inspect-approved-services-in-neocloud.md) keeps unreadable units alongside valid readings. [State is written out](../decisions/003-say-state-in-words.md).

- **Atom** — `ServiceState` renders the same state word, icon and tone in the phone list and inspector.
- **Molecule** — `ServiceReadings` combines unit links, status, observed details, start mode and selection. A failed unit retains its own error.
- **Screen** — `ServiceList` handles filters, search, loading and retry. It supplies the ordered rows and receives the selected unit name.

Open **Partial** and **Phone** in Storybook. The Playwright checks cover the mixed reading, keyboard focus, accessible description, selected state and compact status words.

## Service inspector

ServiceDetail owns navigation, settings and calls to the service manager. Its ServiceOverview organism composes the state chip, unit reading, feedback and available actions. A running service offers Stop, a stopped one offers Start, and either can restart. An unreadable or read-only unit offers no actions. A pending operation locks both native buttons and the inspector menus, including for keyboard users. Only the pending unit shows the waiting message.

The Storybook fixtures use callbacks without a service manager. [Inspector checks](../../tests/ui/overview.spec.js) cover permissions, pending changes and failure feedback. The browser suite separately exercises the real screen with a fixture provider.

See the [Phase 2 layout and interaction checks](phase-2.md).
