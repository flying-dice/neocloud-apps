# Containers

Inspect containers in an approved Docker scope and manage image recipes.

App id `containers`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it; `bun run test:ui` runs the Playwright suite in `tests/ui/`.
