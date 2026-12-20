# Notes

Plain-text notes in folders, as iOS 18 Notes in the house look, and the operations agents use to list, read, write and
add to them. App id `notes`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions, and the design's handover
  ([designs/001-notes.md](requirements/designs/001-notes.md)).
- `requirements/prototype/`: the design, a SwiftUI app for iPhone and iPad (`xcodegen && xcodebuild -scheme
  NotesPrototype …`, see `project.yml`); `-selftest` runs the stories' rules. `spec/screens.json` lists the screens the
  web UI is checked against; `bun run spec:extract` writes their specs and baselines.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 build: it moves onto `@neocloud/shell` in the build stage, from the prototype.

## Where the design overrides the style guide

None known.
