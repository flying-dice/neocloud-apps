# Portfolio design decisions, 12 December 2026

The product owner made these decisions for all fifteen NeoCloud product apps. They extend the [approved migration designs](2026-12-03-migration-review/README.md), which define the iPhone and iPad baselines.

## Desktop follows the approved iPad composition

The approved packet has no desktop pictures. A desktop window uses the approved iPad composition, scaled up with the shared Fleet pane widths from the UI Kit. Pane order, titles, toolbar placement and grouping match the iPad card. The legacy native desktop windows, with their wider leading panes and centred toolbar titles, are historical references only. They no longer govern placement.

A reviewer judges desktop conformance against the iPad card at the nearest equivalent width.

## Every app is a Svelte app on the shared UI Kit

Each app is a small Svelte and Vite app that consumes the shared Fleet UI Kit (`uikit-lit`) at a single pinned revision.

## App styling matches the prototype's own customisation

The Swift prototypes each copy the same design layer: colour and type tokens, navigation bar, sections, rows, search field, empty state, alerts, sidebar and content columns, banners and toasts. On the web that layer lives once in the UI Kit. An app's own CSS may express only what its prototype customises for that app. Resets, focus rings, form controls, lists, dialogs and toolbars come from the Kit.

## Provider-limited states are built against fixtures

Some approved states depend on platform capability that does not exist yet ([NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614) to [NEOC-618](https://flying-dice.atlassian.net/browse/NEOC-618)). Each app builds those states in its UI and proves their layout against the approved design with a fixture provider. Without the capability, the app keeps its explicit unavailable state. The live wiring stays tracked in those tickets.
