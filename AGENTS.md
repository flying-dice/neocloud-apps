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
- `bun run neoc2:test` runs the offline tests of the deploy tool, and checks what every app asks [NeoC2's NeoCloud host](#neoc2s-neocloud-host) for. `bun run neoc2:stage -- --target dev --all` builds all 20 apps and writes `build/neoc2/dev/<id>.tar.gz` for each, without a server or a token. `bun run neoc2:deploy -- --target dev --all` uploads them, and only a person starts it. Each takes app folder names instead of `--all`, and `main` instead of `dev`.
- `bun run neoc2:test:image` starts each app's handler in the official NeoCloud image, without a database or a network, and checks that what the host can't do answers 501. It needs only Docker with BuildKit, and GitHub Actions runs it. The image is pinned by tag and digest in `scripts/neoc2.host.Dockerfile`: change both together (README.md says how), and Bun there with `packageManager`. A new file that the test reads goes in `scripts/neoc2.host.Dockerfile.dockerignore`.
- `bun run neoc2:test:host` runs the same test with a `neocloud` that you built, such as one with an unreleased change. It needs `NEOC2_HOST_BIN`, the program that `cargo build -p neocloud` makes in a checkout of NeoC2's current `main` (`target/debug/neocloud`; build it again after an update, because an older one can lack what the apps use), and runs where that does (a Linux build needs Linux or WSL). CI runs only the image.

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

`.gitlab-ci.yml` installs once, builds every app, and type-checks and runs the UI spec of each app with a prototype spec (its build checked screen by screen against its SwiftUI prototype, and its features played on it) on merge requests and on `main`. On Linux the spec runs Chromium with font hinting off, so text measures as it does on macOS. An app that gets a prototype spec is added to the `.spec-apps` matrix, which feeds both `check` and `spec`, and to the same list in `.github/workflows/ci.yml`; a test compares both with `apps/`.

GitHub Actions (`.github/workflows/ci.yml`, in the mirror `flying-dice/neocloud-apps`) runs the same type check and UI spec on every push to a branch, one job per app, without credentials. Its `handlers` job runs `neoc2:test:image` and blocks too; GitLab has no such job, so where GitHub doesn't run, nothing stands in for it. A newer push stops the older run of its branch, but on `main` the run of every pushed commit ends. In this project's pipelines of a branch (a push to `main`, or one started by hand or the API) and detached ones of a merge request within the project, `github-actions:wait` waits for that run and blocks, and `check` and `spec` are there to start by hand. It needs the CI/CD variable `GH_ACTIONS_READ_TOKEN`. Everywhere else (forks, merged results, merge trains, tags, or without the token) `check` and `spec` run by themselves and block. Change a command in both files: a test compares them.

The `neoc2` job runs the offline tests of the deploy tool and stages every app, and blocks too. Barricade (`flying-dice/barricade2`, the same component as the `neoc2` repository) has Claude and Codex review what passed every other job, with the results of those jobs.

On `main`, the `docs` job builds the developer docs (`packages/docs`) by itself and keeps them as an artifact. They are published only when a person starts the manual `pages` job of that pipeline, which takes that artifact to the GitLab Pages site: http://pages.beluga-sirius.net/flying-dice/nc/neocloud-apps. CI deploys nothing by itself, neither docs nor apps.

The whole repo carries one version. A change reaches a server from this repo, not from a project per app: through `bun run neoc2:deploy`, which a person runs. There are no previews of merge requests.

### NeoC2's NeoCloud host

All 20 app folders run on it, and nowhere else. `APPS` in `scripts/neoc2-stage.mjs` lists them in the order of a deploy: add a new app there, and a test compares it with `apps/`.

- **Two targets, two servers.** The host has no namespaces, so `dev` and `main` are separate servers, each with its own PostgreSQL, and both use the bare app id. `--target` has no default.
- **Settings**, from the environment or `.env`, for `neoc2:deploy` only. A `dev` deploy needs `NEOC2_DEV_ORIGIN`, `NEOC2_DEV_TOKEN` and also `NEOC2_MAIN_ORIGIN`, to check that it doesn't go to main. A `main` deploy needs `NEOC2_MAIN_ORIGIN` and `NEOC2_MAIN_TOKEN`. Neither needs the other's token. If both origins are set they must be different servers, and if both tokens are set they must differ. An origin is only that, with `https` (`http` only on this computer). A missing setting is an error: nothing falls back to the other target.
- **What a deploy does.** It checks the settings and the server, builds and stages all the named apps again, and only then uploads them one by one, the launcher first. It checks each before the next: its version is live, its page is there, the launcher has its entry, and its `GET /api/health` says `ok` (the launcher itself gives its list instead). It stops at the first that fails; those before it stay deployed.
- **How a deploy ends.** With what happened to each app: accepted (the server answered 201, and has this version whatever the checks say after it), verified, not known, refused, or not attempted. Not known is every answer that leaves it open: a broken connection and any 5xx, also a 503, because a proxy can give one after it has passed the upload on. The tool then reads which version is live, and never sends an app twice. Look at the server before you do, also after an accepted version that wasn't verified.
- **Never automatic.** No CI job deploys to it. CI only tests and stages.
- **What an app can use.** `apis` and `require` name only what the app uses of `@neocloud/http`, `sql`, `kv`, `json`, `unicode`, `url`, `uuid`, `env` and `log`. A helper file is required by its path (`./text`), and the registry is `kv://apps/registry`. There is no `@neoc/*`, native module, `exports`, call to another app's backend, outgoing connection or host control (Docker, terminals, services, processes, files, a credential store).
- **What an app can't do here** answers 501 with `{ error = "…" }` in plain words, and the `code` that its page expects, before it changes anything. No empty list or success stands in for it, and the app's README lists it. Secrets never go into SQL or KV.
- **The launcher first.** Every app but `desktop` and the four `notes-*` demos puts its entry on the launcher when it starts, not with the first request. That fails until `desktop` is live, so deploy `desktop` before them or in the same command, which uploads it first. Deploy one of them again if it started before that.
- **Chats before Assistants.** The page of `assistants` uses the API of `chats`, the only such call between apps (`NEEDS` in `scripts/neoc2-stage.mjs`, and a test refuses others). A command with both sends `chats` first. `assistants` alone is refused, before the builds, unless Chats answers on that server.
- **Limits.** An app has at most 2,000 files and 8 MiB, with `public/`, and 64 KiB for its manifest. What a version writes with SQL while it starts stays, also if that deployment fails or is rolled back, so schema changes must suit the version before too.

## Skills

For the look of any screen built on `@neocloud/shell` or `@neocloud/kit`, use `.claude/skills/neocloud-design-guide/`: how to use the developer docs (`packages/docs`) and the style guide, and how to change them. When something has no pattern, propose one to the user and wait for their decision: never add or change the guidance on your own accord.

For making, changing, rebuilding or reviewing an app, use `.claude/skills/neocloud-apps-skill/`: stories with no interface in them, the SwiftUI prototype that is the design, the web UI on `@neocloud/shell`, the UI spec, the features, the backend and deploys. Read it before writing or reviewing any UI. An app not yet built this way is rebuilt to it, starting from its stories.
