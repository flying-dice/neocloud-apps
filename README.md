# NeoCloud apps

One Bun workspace for the NeoCloud desktop and every app that runs in it. It replaces the separate `neocloud-<app>` repositories.

| Path | What it is |
| --- | --- |
| `apps/*` | The apps built the house way (see AGENTS.md): `assistants`, `chats`, `containers`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `terminal`, `todos` and the `notes-*` shell demos, and two exceptions built their own way: `desktop`, the launcher, and `pwadebug`, the install-debugging tool. Each keeps its own `app/` (manifest and Luau entry), `src/` and `requirements/`. |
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

`desktop` is the NeoCloud launcher (app id `apps`). The other folder names in `apps/` are the app ids.

## Deploying to NeoC2's NeoCloud host

Nine apps run there: `desktop`, `notebooks`, `notes`, `projects`, `pwadebug`, `notes-vanilla`, `notes-svelte`, `notes-react` and `notes-vue`. `assistants` stays on the legacy host, because its UI needs Chats.

```sh
bun run neoc2:test                            # the offline tests
bun run neoc2:stage -- --target dev --all     # build, and write build/neoc2/dev/<id>.tar.gz
bun run neoc2:deploy -- --target dev --all    # build and stage again, then upload: only when you mean to
```

Name app folders instead of `--all` for some of them. `notebooks`, `notes`, `projects` and `pwadebug` appear on the launcher, so deploy `desktop` before them or in the same command. The `notes-*` demos run without it.

Only a deploy needs settings, from the environment or `.env`:

| Target | Needs |
| --- | --- |
| `dev` | `NEOC2_DEV_ORIGIN`, `NEOC2_DEV_TOKEN`, and `NEOC2_MAIN_ORIGIN` to check that the deploy doesn't go there |
| `main` | `NEOC2_MAIN_ORIGIN`, `NEOC2_MAIN_TOKEN` |

The two are separate servers with separate databases. If both tokens are set, they must differ. Neither target stands in for the other, and CI deploys to neither. Tokens never go into a commit.

`bun run deploy:dev` and `deploy:main` are for the legacy host, which still has the other apps. AGENTS.md has the limits of both, under "CI and releases".
