# NeoCloud apps

One Bun workspace for the NeoCloud desktop and every app that runs in it. It replaces the separate `neocloud-<app>` repositories.

| Path | What it is |
| --- | --- |
| `apps/*` | The apps built the house way (see AGENTS.md): `assistants`, `chats`, `containers`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `terminal`, `todos` and the `notes-*` shell demos, and two exceptions built their own way: `desktop`, the launcher, and `pwadebug`, the install-debugging tool. Each keeps its own `app/` (manifest and Luau entry), `src/` and `requirements/`. |
| `packages/tooling` | `@neocloud/tooling`: the prototype spec tools and their Playwright configuration. |
| `packages/kit`, `packages/shell`, `packages/pwa`, `packages/docs` | The component kit, the app shell, the install configuration and the developer docs (see AGENTS.md). |
| `scripts` | The tool that builds, checks and deploys the apps to a NeoCloud server, and its tests. |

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

## Deploying

All 20 apps run on NeoC2's NeoCloud host, and this is the only way to deploy them:

```sh
bun run neoc2:test                            # the offline tests
bun run neoc2:stage -- --target dev --all     # build, and write build/neoc2/dev/<id>.tar.gz
bun run neoc2:deploy -- --target dev --all    # build and stage again, then upload: only when you mean to
```

Name app folders instead of `--all` for some of them. The tool puts them in the right order:

- `desktop` first. Every other app but the four `notes-*` demos puts itself on the launcher when it starts, and a deploy fails if it isn't there afterwards.
- `chats` before `assistants`, whose page uses the API of Chats. `assistants` alone needs a server where Chats answers.

The host gives apps no Docker, terminals, processes, services, credential store, files or outgoing connections. Apps that are about these say so on their page and answer 501 for what they can't do. Each app's README has its list.

Only a deploy needs settings, from the environment or `.env` (copy `.env.example`):

| Target | Needs |
| --- | --- |
| `dev` | `NEOC2_DEV_ORIGIN`, `NEOC2_DEV_TOKEN`, and `NEOC2_MAIN_ORIGIN` to check that the deploy doesn't go there |
| `main` | `NEOC2_MAIN_ORIGIN`, `NEOC2_MAIN_TOKEN` |

The two are separate servers with separate databases. If both tokens are set, they must differ. Neither target stands in for the other, and CI deploys to neither. Tokens never go into a commit.

### When a deploy stops

It stops at the first app that fails, never sends an app twice, and ends with what happened to each:

| Line | What it means |
| --- | --- |
| Accepted by the server | The server made this version. It stays, also if a check fails after that. |
| Verified | The version is live, and its page, its handler and its place on the launcher are there. |
| Not known | The answer doesn't tell whether the app was deployed, such as a 503 of a proxy or a connection that broke. The line has the version that is live now. |
| Refused | The server didn't take it, and the version before is still live. |
| Not attempted | Nothing was sent. |

After "Not known", or "Accepted" without "Verified", look at the server before you send that app again.

### Trying the handlers on this computer

```sh
bun run neoc2:test:image
```

This starts each app in the official NeoCloud image, without a database, and checks that what the host can't do answers 501. It needs only Docker with BuildKit, on amd64 or arm64. The first run downloads the images. The test itself has no network, no mount and no setting of this computer. GitHub Actions runs it on every push.

The image is pinned in `scripts/neoc2.host.Dockerfile`. To test with a newer host, change the tag (`neoc2-` and the NeoC2 commit) and the digest together. `docker buildx imagetools inspect flyingdice/neocloud:neoc2-<commit>` prints the digest of the index; don't take that of one platform. Bun is pinned there too, at the version of `packageManager` in `package.json`.

To run the same test with a host that you build, such as one with a change that isn't released, use `bun run neoc2:test:host`. Build from NeoC2's current `main`, because an older one can lack what the apps use:

```sh
# in a checkout of NeoC2, on an up-to-date main
cargo build -p neocloud             # makes target/debug/neocloud
# here, with the path of that checkout
NEOC2_HOST_BIN=/path/to/neoc2/target/debug/neocloud bun run neoc2:test:host
```

It runs where that program does, so a Linux build needs Linux or WSL. CI runs only the image.

## Publishing the developer docs

Each pipeline of `main` builds the docs in its `docs` job and keeps them as an artifact. To publish them on GitLab Pages, start the manual `pages` job of that pipeline. Nothing publishes them by itself.
