# Projects

A person's projects, each with its issues by status and its pages, as iOS 18 Reminders keeps lists. App id `projects`.
Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (iPhone and iPad), laid out as Chats' prototype; the
vault (`requirements/index.md`, stories, decisions, designs) says what it must achieve and why. The handover is
`requirements/designs/001-projects.md`, and the agents' operations are `requirements/designs/002-projects-api.md`.

- `bun run spec:extract -- --udid <iPhone 16 Pro>` (and `-- --device "iPad (7th generation)" --udid <iPad>`) captures
  the prototype's screens into `requirements/prototype/spec/`, the baselines the web UI is checked against.
- The prototype's rules: launch it with `-selftest` (`xcrun simctl launch --console-pty <device>
  dev.neocloud.projects.prototype -selftest`).

## Status

The design stage is done; the web UI in `src/` is still the Framework7 build, to be rebuilt in Svelte on
`@neocloud/shell` from the prototype. `app/` is the manifest (`neocloud.json`) and the Luau backend (`main.luau`).

## On iPad

Three columns, as iPadOS Notes (style guide rule 19): Projects (hidden at rest), the project's issues or pages, and the
open issue or page. The add button (New Issue or New Page) sits top right of the rightmost panel (rule 20).
