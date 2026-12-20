# NeoCloud Pages

Publish folders of this machine as sites that others on the network read in a browser, served by one web server
container on the node's Docker. App id `pages`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions and designs.
- `requirements/prototype/`: the design, a SwiftUI prototype for iPhone and iPad laid out as iOS 18 Settings
  ([design](requirements/designs/001-pages.md)). `bun run spec:extract -- --udid <simulator>` writes its spec and
  baselines to `requirements/prototype/spec/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 build: it is rebuilt on `@neocloud/shell` from the prototype in the build
  stage.
