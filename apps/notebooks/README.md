# Notebooks

Read and write Markdown notes with links, backlinks and tags, in separate notebooks, laid out as iOS 18 Notes. App id
`notebooks`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: the [index](requirements/index.md), the stories, the decisions and the designs.
- `requirements/prototype/`: the SwiftUI prototype, the design for iPhone and iPad (`project.yml`, `Sources/`), its light
  baselines in `screens/`, and the spec the web UI is checked against in `spec/` (`bun run spec:extract`).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 build: it moves onto `@neocloud/shell` in the build stage.

## Where the design overrides the style guide

- **Done is not the outermost item while writing** (rule 4's selection precedent puts it trailing): Edit and Done share
  the second place so New Note stays outermost and the bar doesn't move (requirements/decisions/003-read-then-write.md).
