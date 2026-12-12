# Portfolio design decisions, 12 December 2026

The product owner made these decisions for all fifteen NeoCloud product apps. They extend the [approved migration designs](2026-12-03-migration-review/README.md), which define the iPhone and iPad baselines.

## Desktop follows the approved iPad composition

The approved packet has no desktop pictures. A desktop window uses the approved iPad composition, scaled up with the shared Fleet pane widths from the UI Kit. Pane order, titles, toolbar placement and grouping match the iPad card. The legacy native desktop windows, with their wider leading panes and centred toolbar titles, are historical references only. They no longer govern placement.

A reviewer judges desktop conformance against the iPad card at the nearest equivalent width.

### Pane widths

Pane widths are a per-card value. Each app measures its card's dividers at 1032 points and sets the Kit's pane-width variables to the same proportions. Narrower and wider windows scale from that measurement.

## A function the card does not draw

The card governs what is visible. A story or decision governs what the app can do. When a story needs a function that the card shows no control for, the app reaches the function through a control the card already draws, usually its More menu or the item's own detail. It does not add a button, a bar item or a row action that the card lacks. A visual treatment that only a test or a design note asks for, such as striking through a finished task, follows the card. Where a story's wording itself requires a visible difference, the app records a design note for the product owner.

## Product owner rulings, 13 December 2026

- **Controls a story needs that the card does not draw** stay visible: search on the Skills and Pages iPad lists, Terminal's More button, Edit and More on the Skills phone reader, and the Notebooks list's More menu at 834. Each app records a design note naming the story. This narrows "A function the card does not draw" for these cases.
- **A story's rule beats the card's sample content.** Tags stay in name order (Skills story 012, Notebooks story 006) and Containers says "This Node" rather than "This Mac". Each app records a design note naming the story.
- **Pane widths scale with the window.** Per-card width hooks are proportional to the 1032 card (`calc(100vw * <card px> / 1032)`), with no cap below 1600.
- **Terminal keeps light chrome in the light appearance** (Terminal decision 004). The card's navy chrome applies to the dark appearance.
- **Accessible colour exceptions stay.** Where a card colour fails WCAG contrast, the app uses the nearest colour that passes and records it: the Agents done check, the DNS status dot, and the DNS teal accent wherever it draws text.

## Every app is a Svelte app on the shared UI Kit

Each app is a small Svelte and Vite app that consumes the shared Fleet UI Kit (`uikit-lit`) at a single pinned revision.

## App styling matches the prototype's own customisation

The Swift prototypes each copy the same design layer: colour and type tokens, navigation bar, sections, rows, search field, empty state, alerts, sidebar and content columns, banners and toasts. On the web that layer lives once in the UI Kit. An app's own CSS may express only what its prototype customises for that app. Resets, focus rings, form controls, lists, dialogs and toolbars come from the Kit.

## Provider-limited states are built against fixtures

Some approved states depend on platform capability that does not exist yet ([NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614) to [NEOC-618](https://flying-dice.atlassian.net/browse/NEOC-618)). Each app builds those states in its UI and proves their layout against the approved design with a fixture provider. Without the capability, the app keeps its explicit unavailable state. The live wiring stays tracked in those tickets.
