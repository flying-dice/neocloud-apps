# App starter

Copy this folder to `apps/<name>` to start a NeoCloud app. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

1. Rename the package to `@neocloud/<name>` in `package.json` and fill in `app/neocloud.json`.
2. Write the stories in `requirements/stories/` and the SwiftUI prototype in `requirements/prototype/`.
3. Serve data from `app/main.luau` and build the UI in `src/`.
4. Add the app to the `ui` matrix in `.gitlab-ci.yml`.
