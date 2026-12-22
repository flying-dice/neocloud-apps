# Apps

The NeoCloud desktop: every app that registers itself, in windows, iPadOS Stage Manager style.

**The launcher is the one exception to how apps are built here** (`.claude/skills/neocloud-apps-skill/`). It is a Svelte
page with its own components and styles, on no UI framework and not on `@neocloud/shell`: it is the frame every other app
opens in, not an app screen, so the house app style guide doesn't govern it. Its design is its own prototype in
`requirements/prototype/`. The notes in `design/` are history from the Framework7 migration and no longer govern any app.

App id `apps`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it.

## Launcher checks

Desktop has no story files. The two feature groups in [tests/features](tests/features) are inferred from
the SwiftUI proposal and [its model checks](requirements/prototype/Tests/ModelChecks.swift).

- **Find apps** follows the registry, filtering and submission rules in Model.swift and HomeScreen.swift.
- **Manage windows** follows the phone stage and window menu in Windows.swift and the model's window lifecycle.

From the repository root, run `bun install --frozen-lockfile --ignore-scripts` as CI does.
The [workspace lockfile](../../bun.lock#L62-L78) records the Desktop test dependencies under
`apps/desktop.devDependencies`, including `@neocloud/tooling`, `@playwright/test`,
`@sveltejs/ts-content-mapper`, `svelte-check` and `typescript`. Some review tools omit lockfiles
from diffs. Use `git diff main...HEAD -- bun.lock` to inspect dependency changes directly.

From `apps/desktop`, run `bun run spec:extract` for the Home capture and `bun run features:prototype` for the shared scenarios
on an iPhone 17 Pro simulator with iOS 27 or newer. When multiple runtimes are installed, pass
`--udid <simulator>` to each command. After changing scenarios, commit the refreshed
`tests/features/prototype-results.json` so the web suite can verify the prototype passed each scenario.
Run `bun run check`
and `bun run test:spec` for the web checks. The Home capture supplies the shared viewport and clock.
The web gate checks behaviour only. The custom launcher and the glass proposal have different layouts.

[Extra Playwright checks](tests/spec/launcher.spec.js) exercise keyboard focus, no matches, empty and
unavailable registries, refresh, closing, frame retention, reload, restoration and wide split layouts.
The web launcher polls for recovery and labels its action Close. The prototype offers Try Again and
names the app in its close action. Those differences prevent using identical steps for these checks.

The registry and frame documents are local fixtures. These checks cannot establish live registration,
embedded app behaviour, native draft confirmation, device keyboard handling or installed PWA behaviour.
