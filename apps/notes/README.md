# Notes

An iPad-style notes app: Framework7 Svelte window, notes in the app's own Postgres schema.

App id `notes`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it; `bun run test:ui` runs the Playwright suite in `tests/ui/`.
