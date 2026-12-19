# NeoCloud apps

One Bun workspace for the NeoCloud desktop and every app that runs in it. It replaces the separate `neocloud-<app>` repositories.

| Path | What it is |
| --- | --- |
| `apps/*` | One folder per app: `agents`, `assistants`, `chats`, `containers`, `desktop`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `pwadebug`, `services`, `skills`, `terminal`, `todos`, and the `notes-*` shell demos. Each keeps its own `app/` (manifest and Luau entry), `src/` and `requirements/`. |
| `packages/ui` | `@neocloud/ui`: the iOS frame styles every Framework7 app imports (`@neocloud/ui/ios.css`). |
| `packages/tooling` | `@neocloud/tooling`: the prototype spec tools and their Playwright configuration. |
| `packages/kit`, `packages/shell`, `packages/pwa`, `packages/docs` | The component kit, the app shell, the install configuration and the developer docs (see AGENTS.md). |
| `templates/app` | The starter for a new app. Copy it to `apps/<name>`. |

## Working here

```sh
bun install                         # once, at the root
bun run build                       # build every app
cd apps/notes-svelte
bun run dev                         # one app
bun run docs                        # at the root: the developer docs, port 6006
```

Dependency versions are pinned once, in `workspaces.catalog` in the root `package.json`. Apps depend on them as `"catalog:"`. To change a version, change it there and run `bun install`.

`desktop` is the NeoCloud launcher (app id `apps`). The other folder names are the app ids.
