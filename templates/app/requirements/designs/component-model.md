# Component model

The starter keeps a single source of markup for production and Storybook. Change the production control, document its visible states and test the built catalog before extending an app.

| Layer | Responsibility |
| --- | --- |
| Atom | ItemHeading owns the focusable h1. Its page receives the element for focus restoration. |
| Molecule | ItemRows combines Framework7 list links, names, summaries and selected state. It accepts records and emits an item ID. |
| Organism | EmptyState composes symbol, heading, guidance and optional recovery. Creation stays in the page controls. |
| Organism | ItemContent renders the selected record’s summary, source file and explanation. Long paths wrap inside the detail pane. It takes one record and has no router or store dependencies. |
| Template | The Framework7 master and detail view places rows and content side by side when space allows. |
| Page | ItemsPage and ItemPage own loading, navigation, selection and focus. |

In the phone story no row is current. In the split story exactly one link is current. A row's accessible name is its title and the summary describes it. Preserve item-row and the data-item identifier across breakpoints. Keep fixtures independent of the app store and API.

See the [Phase 2 layout and interaction checks](phase-2.md).
