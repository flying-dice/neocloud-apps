# NeoCloud apps

One Bun workspace for the NeoCloud desktop and every app that runs in it. It replaces the separate `neocloud-<app>` repositories.

| Path | What it is |
| --- | --- |
| `apps/*` | One folder per app: `agents`, `calculator`, `containers`, `desktop`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `telemetry`, `terminal`, `todos`. Each keeps its own `app/` (manifest and Luau entry), `src/`, `stories/`, `tests/`, `requirements/` and `scripts/`. |
| `packages/ui` | `@neocloud/ui`: the iOS frame styles every Framework7 app imports (`@neocloud/ui/ios.css`). |
| `packages/tooling` | `@neocloud/tooling`: the shared Storybook and Playwright configuration. |
| `templates/app` | The starter for a new app. Copy it to `apps/<name>`. |

## Working here

```sh
bun install                         # once, at the root
bun run build                       # build every app
cd apps/calculator
bun run dev                         # one app
bun run build-storybook && bun run test:ui:built
```

Dependency versions are pinned once, in `workspaces.catalog` in the root `package.json`. Apps depend on them as `"catalog:"`. To change a version, change it there and run `bun install`.

`desktop` is the NeoCloud launcher (app id `apps`). The other folder names are the app ids.

## Status

CI builds, unit-tests and UI-tests every app (`.gitlab-ci.yml`). Deploy and release jobs have not been moved over from `neocloud-common-ci` yet.
