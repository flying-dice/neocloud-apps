# NeoCloud Pages

Publish operator-approved folders of static files through the node operator's Pages provider.

App id `pages`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it; `bun run test:ui` runs the Playwright suite in `tests/ui/`.
