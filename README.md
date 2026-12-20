# NeoCloud apps

One Bun workspace for the NeoCloud desktop and every app that runs in it. It replaces the separate `neocloud-<app>` repositories.

| Path | What it is |
| --- | --- |
| `apps/*` | The apps built the house way (see AGENTS.md): `assistants`, `chats` and the `notes-*` shell demos (Chats and Assistants are still moving onto the shell), and two exceptions built their own way: `desktop`, the launcher, and `pwadebug`, the install-debugging tool. Each keeps its own `app/` (manifest and Luau entry), `src/` and `requirements/`. |
| `f7/*` | The apps still on Framework7, laid out the same way: `agents`, `containers`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `terminal`, `todos`. Each moves to `apps/` once rebuilt. |
| `packages/ui` | `@neocloud/ui`: the iOS frame styles the `f7/` apps import (`@neocloud/ui/ios.css`). |
| `packages/tooling` | `@neocloud/tooling`: the prototype spec tools and their Playwright configuration. |
| `packages/kit`, `packages/shell`, `packages/pwa`, `packages/docs` | The component kit, the app shell, the install configuration and the developer docs (see AGENTS.md). |

## Working here

```sh
bun install                         # once, at the root
bun run build                       # build every app
cd apps/notes-svelte
bun run dev                         # one app
bun run docs                        # at the root: the developer docs, port 6006
```

Dependency versions the apps share are pinned once, in `workspaces.catalog` in the root `package.json`, and apps depend on them as `"catalog:"`; to change one, change it there and run `bun install`. A dependency only one app needs (React or Vue in the `notes-*` demos) is pinned exactly in that app's own `package.json`.

`desktop` is the NeoCloud launcher (app id `apps`). The other folder names, in `apps/` and `f7/`, are the app ids.
