# Services

The machine's background services: what is running, what failed and what each runs, laid out as an iOS 18 Settings
page, and in three columns on iPad as iPadOS Notes. App id `services`. Rules and commands are in the
[root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions and the
  [design handover](requirements/designs/001-services.md).
- `requirements/prototype/`: the SwiftUI prototype for iPhone and iPad, the design. `bun run spec:extract` captures its
  screens into `requirements/prototype/spec/` (iPhone 16 Pro and iPad (7th generation), dark); the light baselines are
  in `requirements/prototype/screens/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`). It only reads services today (story 015); the
  change stories (005 to 009) are designed but not served.
- `src/`: the web UI. Still the Framework7 build; it moves onto `@neocloud/shell` in the build stage.
