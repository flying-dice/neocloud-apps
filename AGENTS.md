# Working in the NeoCloud apps monorepo

One Bun workspace holds the NeoCloud launcher and every app that runs in it. Keep this the only `AGENTS.md`. Each app's `README.md` and `requirements/stories/` hold what is specific to it.

## Where things are

| Path | What it is |
| --- | --- |
| `apps/<name>/` | One app built the house way (`.claude/skills/neocloud-apps-skill/`): `app/` (manifest `neocloud.json` and Luau entry), `src/` (the UI), `requirements/`. Only such apps go here, and the two exceptions below. |
| `apps/desktop/` | The launcher, app id `apps`: the Home Screen that opens every registered app in a window. A standing exception: a Svelte page on no UI framework, with its own design (its README). |
| `apps/pwadebug/` | PWA Debug: the reference install configuration and the tools for debugging installed web apps. A standing exception: a debugging tool, built its own way, not a product app (its README). |
| `packages/kit/` | `@neocloud/kit`: NeoCloud's component kit, Lit web components (`nc-*`) and their `NC*` classes, and the Svelte patterns Chats and Assistants use. |
| `packages/shell/` | `@neocloud/shell`: the app shell as framework-neutral custom elements (`nc-app`, `nc-stack`, `nc-screen`, `nc-list`, …) on the kit, and the Notes blueprint its demos share. Its `STYLE-GUIDE.md` is the house look: read it before designing or reviewing any screen. |
| `packages/pwa/` | `@neocloud/pwa`: what makes an app installable (manifest, icons, page head) as a Vite plugin, `neocloudApp()` (an app's whole Vite config), and the icon generator. |
| `packages/tooling/` | `@neocloud/tooling`: the prototype spec tools (`prototype-spec/`), the feature tools (`prototype-features/`) and their Playwright config. |
| `packages/docs/` | `@neocloud/docs`: the developer docs, one Storybook: getting started, the guidelines, every shell element and NC kit component, and the patterns. Not used to align designs with the product: the UI spec does that. |
| `.claude/skills/neocloud-apps-skill/` | How an app is built here, end to end. See [Skills](#skills). |

Folder names are the app ids, except `desktop`, whose id is `apps`. In `apps/`: `assistants`, `chats`, `containers`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `terminal` and `todos`, the launcher `desktop`, `pwadebug`, and the `notes-*` demos. `pwadebug` holds the reference install configuration and the tools for debugging installed web apps (see its README). `notes-vanilla`, `notes-svelte`, `notes-react` and `notes-vue` are the same Notes demo built on `@neocloud/shell` in each framework (see packages/shell's README).

## Commands

Run `bun install` once at the root. Then, from the root or an app folder:

- `bun run build` (root builds every app in `apps/`; in an app folder, only that app).
- `bun run dev` in an app folder for its dev server.
- `bun run docs` at the root serves the developer docs (`packages/docs`) on port 6006; `bun run --filter @neocloud/docs check` there checks every story renders, in light and dark, against a served build.
- `bun run spec:extract` in an app folder with a prototype spec (`requirements/prototype/spec/screens.json`) opens each listed screen of the SwiftUI prototype in the Simulator and writes its controls and texts, with their frames, to `requirements/prototype/spec/<device>/` (`packages/tooling/prototype-spec`). `bun run test:spec` builds the web app and checks each screen against that spec in Playwright, with the API answered by `tests/spec/fixtures.js` (the prototype's sample data); reports go to `build/spec/`. When the implementation needs a control the prototype lacks, add it to the prototype and extract again.
- `bun run features:prototype` in an app folder with features (`tests/features/*.feature`, one per story) plays each scenario on the SwiftUI prototype in the Simulator and records which pass in `tests/features/prototype-results.json` (`packages/tooling/prototype-features`). `bun run test:spec` then plays the same scenarios on the web build, and refuses one the prototype hasn't passed as written.
- `bun run neoc2:test` runs the offline tests of the NeoC2 deploy tool. `bun run neoc2:stage -- --target dev --all` builds the nine apps that [NeoC2's NeoCloud host](#neoc2s-neocloud-host) supports and writes `build/neoc2/dev/<id>.tar.gz` for each, without a server or a token. `bun run neoc2:deploy -- --target dev --all` uploads them, and only a person starts it. Each takes app folder names instead of `--all`, and `main` instead of `dev`.
- `bun run deploy:dev` deploys to the legacy host: the apps changed since `origin/main` (all after a change to `packages/` or `bun.lock`), except those on NeoC2, to the dev namespace on vos-dev, as the pipeline does. `bun run deploy:dev -- chats dns` deploys named apps, `bun run deploy:dev:all` every app, `bun run deploy:main` the same to the main namespace (bare app ids, listener 8443; the CI job `deploy-main` is manual), and `--dry-run` or `--seal-only` stop before the upload. It reads `VOS_DEV_HOST` and `NEOCLOUD_API_TOKEN` from `.env` (copy `.env.example`; `.env` is gitignored).
- `bun test ./scripts/legacy.test.mjs` checks, offline, what the legacy deploy picks and how it translates the NeoC2 apps.

Dependency versions the house stack shares (Svelte, Vite, the kit's and the shell's dependencies) are pinned once, in `workspaces.catalog` in the root `package.json`, and apps declare them as `"catalog:"`: change a version there and run `bun install`. A dependency only one app needs, such as React or Vue in the `notes-react` and `notes-vue` demos, is pinned to an exact version in that app's own `package.json`, so the app is self-contained; it doesn't go in the catalog. Svelte is the house's choice of framework; the shell works in any, which the other demos show.

## Working rules

- **Start from the requirements.** Every product change starts in the app's `requirements/stories/`, read before implementation files. The SwiftUI prototype is in `requirements/prototype/`. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).
- **Design before UI.** For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. When the design and the house style disagree, the design wins.
- **Shared code goes in `packages/*`.** If two apps need the same style or config, move it there. Don't copy it between apps.
- **Boy-scout.** Process fixes a change runs into (a flaky step, a missing pin, a stale instruction) stay in that change.
- **Push once.** If CI fails, reproduce the failure locally before fixing it. Don't debug by pushing.
- **A video demo for every visual change.** A merge request that changes what a person sees (an app's web UI, a shell or kit element, the launcher, a prototype) carries a video of it working, so it can be approved from the video. Record the built app running on the iOS simulators the change touches: the iPhone 17 Pro on iOS 27, and the iPad (7th generation) for iPad layouts, in each orientation and appearance the change affects (`xcrun simctl io <device> recordVideo --codec h264 <file>.mp4`). Show the before state where it helps, then the change doing what the issue asks. Upload the video to the merge request and put it in the description under **Demo**. Recordings go in the session scratchpad, never in the repo. A change nobody can see (CI, tooling, docs) says "No visual change" there instead.
- **Commits** are made only when the user asks, written as [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): description`, the scope the app or package (`feat(terminal): …`, `fix(kit): …`) and none for repo-wide changes (`ci: …`), and the description says what a person gains, not what the code does. References go in a `Refs:` footer (`Refs: #11`). End messages with the session's attribution lines.
- **Status updates** on work (in chat, issues and merge requests) follow [Conventional Status](https://flying-dice.github.io/conventional-status): the same `type(scope): description` form as commits, the description saying what a person gains and where the work stands.
- **Secrets** never go into files or commits. Scratch output (screenshots, test scripts) goes in the session scratchpad, never in the repo.

## Web UI stack (`apps/`)

Svelte 5 and Vite on `@neocloud/shell`, laid out as `apps/notes-svelte`, the reference app. The whole way an app is built (stories, SwiftUI prototype, web UI, UI spec, features, backend) is in `.claude/skills/neocloud-apps-skill/`.

- **The shell's elements.** Screens are `nc-app`, `nc-stack`, `nc-screen`, `nc-list`, `nc-row` and the rest of `@neocloud/shell`, with `@neocloud/kit`'s elements only where the shell has none (sheets, alerts, the iPad split view). Don't style their insides, wrap another kit, or copy one into an app.
- **The build.** `vite.config.js` is `neocloudApp()` from `@neocloud/pwa/vite` with `kit()` and `svelte()`; `src/main.ts` imports `@neocloud/shell` and mounts `App.svelte`.
- **Bundled locally.** Everything ships in the Vite build. Nothing loads from a CDN or another origin.

## CI and releases

`.gitlab-ci.yml` installs once, builds every app, and type-checks and runs the UI spec of each app with a prototype spec (its build checked screen by screen against its SwiftUI prototype, and its features played on it) on merge requests and on `main`. Both block. On Linux the spec runs Chromium with font hinting off, so text measures as it does on macOS. An app that gets a prototype spec is added to the `.spec-apps` matrix, which feeds both `check` and `spec`. The `neoc2` job runs the tests of both deploy tools and stages the nine NeoC2 apps, offline. Barricade (`flying-dice/barricade2`, the same component as the `neoc2` repository) has Claude and Codex review what passed every other job, with the results of those jobs.

On `main`, a `pages` job publishes the developer docs (`packages/docs`) as the GitLab Pages site: http://pages.beluga-sirius.net/flying-dice/nc/neocloud-apps.

The whole repo carries one version. A change reaches a server from this repo, not from a project per app: through `bun run neoc2:deploy`, which a person runs, or on the legacy host through `scripts/deploy.mjs` (the dev previews below, and `deploy-main`).

### NeoC2's NeoCloud host

Nine app folders run on it: `desktop` (id `apps`), `notebooks`, `notes`, `projects`, `pwadebug`, `notes-vanilla`, `notes-svelte`, `notes-react` and `notes-vue`. The others need native libraries or APIs that this host refuses, or are not ported, and the tool refuses them rather than leaving something out. `assistants` stays on the legacy host because its UI needs Chats, which is there.

- **Two targets, two servers.** The host has no namespaces, so `dev` and `main` are separate servers, each with its own PostgreSQL, and both use the bare app id. `--target` has no default.
- **Settings**, from the environment or `.env`, for `neoc2:deploy` only. A `dev` deploy needs `NEOC2_DEV_ORIGIN`, `NEOC2_DEV_TOKEN` and also `NEOC2_MAIN_ORIGIN`, to check that it doesn't go to main. A `main` deploy needs `NEOC2_MAIN_ORIGIN` and `NEOC2_MAIN_TOKEN`. Neither needs the other's token. If both origins are set they must be different servers, and if both tokens are set they must differ. An origin is only that, with `https` (`http` only on this computer). A missing setting is an error: nothing falls back to the other target, or to `VOS_DEV_HOST` and `NEOCLOUD_API_TOKEN`.
- **What a deploy does.** It checks the settings and the server, builds and stages all the named apps again, and only then uploads them one by one, the launcher first. It checks that each is live, and stops at the first that fails; those before it stay deployed. When it says that it is not known whether an app was deployed, look at the server before sending it again.
- **Never automatic.** No CI job deploys to it. CI only tests and stages.
- **Names.** In these apps, `apis` and `require` use `@neocloud/http`, `@neocloud/sql`, `@neocloud/json` and `@neocloud/unicode`, a helper file is required by its path (`./text`), and the registry stays `kv://apps/registry`. No `@neoc/*`, native modules or host control (Docker, terminals, services, processes).
- **The launcher first.** `notebooks`, `notes`, `projects` and `pwadebug` register themselves with the launcher when they start, which fails until `desktop` is live, and a deploy checks that their entry is there. So deploy `desktop` before them or in the same command, which uploads it first. Deploy one of them again if it started before that. The four `notes-*` demos register nothing and run without it.
- **Limits.** An app has at most 2,000 files and 8 MiB, with `public/`, and 64 KiB for its manifest. What a version writes with SQL while it starts stays, also if that deployment fails or is rolled back, so schema changes must suit the version before too.

### The legacy host

**The NeoC2 apps on it.** Only a person deploys one of the nine there, by naming it or with `all`. The script then writes the older names (`neocloud:http`, `@neoc/json` and so on) into its temporary copy; the sources, `resource_allowlist` and `kv://apps/registry` stay as they are. A `@neocloud/*` module without an older name in `scripts/legacy.mjs` fails the deploy. When an app moves to NeoC2 or a new one is added, change `APPS` in `scripts/neoc2-stage.mjs` (for a move) and the `changes` of `deploy-dev` in `.gitlab-ci.yml` together: a test compares them with the folders in `apps/`.

**Dev previews.** A merge request, or a push to `main`, deploys the apps it changed to the shared `dev~<app>` namespace on vos-dev, and never one of the nine on NeoC2. A change to `packages/` or `bun.lock` deploys all the others. A change to the CI file, the root `package.json` or `scripts/` deploys nothing by itself: name the apps that should show it. Each app is sealed into one package (`.app.ntar`) by the pinned `neoc` CLI, from its `app/` folder and its build, and that package is uploaded; the job then waits until the dev listener serves the new revision. An app with no `loom.config.luau` gets a default one, and an app whose loom config allows a native module (`bollard`, `keyring`, `agent_client_protocol`, `hyper` and the others pinned in `scripts/deploy.mjs`) gets that module's library inside its package. Only the Keychain app holds the `keyring` grant: other apps ask it for a secret through its `secrets_get` export. The jobs run `scripts/deploy.mjs`, the same script as `bun run deploy:dev`. To deploy by hand from CI, run a pipeline on a branch from the web UI with `DEV_APPS` set (app folders, or `all`) and play `deploy-dev-manual`, which refuses a blank `DEV_APPS`, as `deploy-main` does. An app's last deploy replaces its previous one, and `NEOCLOUD_API_TOKEN` and `VOS_DEV_HOST` are group variables.

## Skills

For the look of any screen built on `@neocloud/shell` or `@neocloud/kit`, use `.claude/skills/neocloud-design-guide/`: how to use the developer docs (`packages/docs`) and the style guide, and how to change them. When something has no pattern, propose one to the user and wait for their decision: never add or change the guidance on your own accord.

For making, changing, rebuilding or reviewing an app, use `.claude/skills/neocloud-apps-skill/`: stories with no interface in them, the SwiftUI prototype that is the design, the web UI on `@neocloud/shell`, the UI spec, the features, the backend and deploys. Read it before writing or reviewing any UI. An app not yet built this way is rebuilt to it, starting from its stories.
