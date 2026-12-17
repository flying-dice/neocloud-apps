# Containers component model

The [qualified Docker scope](../stories/025-use-containers-on-neocloud.md) exposes inspection and omits lifecycle switches.

- **Atom** — `ContainerState` repeats the same status text and symbol in the phone row and inspector. The inspector can show pending progress.
- **Molecule** — `ContainerRows` presents the container name, image, state and optional provider details. Loading placeholders follow the same geometry. Opening a record passes the scoped ID.
- **Screen** — `Inventory` supplies filtered data, selection, layout and capabilities. It retains provider recovery and recipe navigation.

Check **Read Only**, **Phone** and **Loading** in Storybook. Playwright checks the active selection, keyboard focus, read-only controls and written state on phones.

## Container inspector

ContainerOverview composes the container name, image, optional stack, state chip, action controls and feedback. The inspector passes capabilities and the pending ID, keeps the data requests and chooses between logs and details. In a read-only scope the component explains the restriction and omits every control, even when a restart flag is present.

The [overview tests](../../tests/ui/overview.spec.js) use synthetic IDs and callback spies. They exercise read-only, running, stopped and pending states without contacting Docker.

See the [Phase 2 layout and interaction checks](phase-2.md).
