# Apps

The NeoCloud desktop: every app that registers itself, in windows, iPadOS Stage Manager style.

**The launcher is the one exception to how apps are built here** (`.claude/skills/neocloud-apps-skill/`). It is a Svelte
page with its own components and styles, on no UI framework and not on `@neocloud/shell`: it is the frame every other app
opens in, not an app screen, so the house app style guide doesn't govern it. Its design is its own prototype in
`requirements/prototype/`. The notes in `design/` are history from the Framework7 migration and no longer govern any app.

App id `apps`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it.
