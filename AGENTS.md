# Working in the NeoCloud apps monorepo

One Bun workspace holds the NeoCloud launcher and every app that runs in it. This is the only `AGENTS.md`: there are none per app. Each app's `README.md` and `requirements/index.md` hold what is specific to it.

## Where things are

| Path | What it is |
| --- | --- |
| `apps/<name>/` | One app: `app/` (manifest `neocloud.json` and Luau entry), `src/` (Svelte), `stories/`, `tests/`, `requirements/` (the product vault), `scripts/` (CI and packaging). |
| `apps/desktop/` | The launcher, app id `apps`: the Home Screen that opens every registered app in a window. |
| `packages/ui/` | `@neocloud/ui`: the shared iOS frame styles (`@neocloud/ui/ios.css`). Change it here once, for every app. |
| `packages/tooling/` | `@neocloud/tooling`: the shared Storybook main and Playwright config. Apps re-export them. |
| `templates/app/` | The starter for a new app. Copy it to `apps/<name>`. |
| `.claude/skills/` | Skills for agents working here. See [Skills](#skills). |

Folder names are the app ids, except `desktop`, whose id is `apps`. The apps are `agents`, `calculator`, `containers`, `desktop`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `services`, `skills`, `telemetry`, `terminal` and `todos`. `skills` is a NeoCloud app that manages skill bundles; it isn't the skills in this repo's `.claude/skills/`.

## Commands

Run `bun install` once at the root. Then, from the root or an app folder:

- `bun run build` (root builds every app; in an app folder, only that app).
- `bun run dev` in an app folder for its dev server.
- `bun run build-storybook && bun run test:ui:built` in an app folder for its Storybook UI suite.
- `node --test tests/unit/*.test.js` in an app folder, where it has unit tests.
- `bun run ci` in an app folder runs that app's `scripts/ci.py`: the same steps CI runs, cheapest first, stopping at the first failure. `bun run ci -- --help` lists the flags.

- `node templates/app/scripts/dev-remote.mjs apps/<app>` (or `bun run dev:remote` in an app that has it) rebuilds the app on every save, deploys it to `dev~<app>` on vos-dev and reloads every open page, so a phone on the tailnet shows the change at `https://vos-dev.beluga-sirius.ts.net:8444/apps/<app>/`. It needs the node's API token in `NEOCLOUD_TOKEN` or `~/.neocloud/token`, and the `neocloud` CLI on PATH (inside WSL on Windows). Production on 8443 is untouched.

Dependency versions are pinned once, in `workspaces.catalog` in the root `package.json`. Apps declare `"catalog:"`. Change a version in the catalog and run `bun install`; never put a version range or a different pin in an app.

Tests and checks must never read a lock file. Pins come from the catalog, installed versions and licences from each package's own `package.json`.

## Working rules

- **Start from the requirements.** Every product change starts in the app's `requirements/index.md` vault: stories, decisions and acceptance criteria, before implementation files. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).
- **Design before UI.** For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. Follow the [SwiftUI Prototyping Skill](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817). When the design and the house style disagree, the design wins.
- **Migration approval.** For the [NeoCloud app migration](https://flying-dice.atlassian.net/browse/NEOC-580), present one review packet for all 15 product apps (requirements, baseline screenshots, open design decisions). Record the product owner's explicit approval and the packet link in NEOC-580 before starting any implementation in the batch.
- **Shared code goes in `packages/*`.** If two apps need the same style or config, move it there. Don't copy it between apps.
- **Boy-scout.** Process fixes a change runs into (a flaky step, a missing pin, a stale instruction) stay in that change.
- **Push once.** If CI fails, reproduce the failure locally before fixing it. Don't debug by pushing.
- **Commits** are made only when the user asks. End messages with the session's attribution lines.
- **Secrets** never go into files or commits. Scratch output (screenshots, test scripts) goes in the session scratchpad, never in the repo.

## Web UI stack (every app)

Svelte and Vite on [Framework7 Svelte](https://framework7.io/svelte/introduction.html) in the iOS theme.

- **Exact versions.** `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0, `@sveltejs/vite-plugin-svelte` 7.3.2, from the root catalog. Change them only with the launcher.
- **Setup.** `src/main.js` mounts with Svelte 5's `mount`, uses Framework7's lite core and `Framework7.use(Framework7Svelte)`, imports only the component modules and stylesheets the app uses, and imports `@neocloud/ui/ios.css` before the app's own styles. `src/App.svelte` renders an `App` with `theme="ios"`.
- **Real Framework7 controls.** Use Framework7 Svelte's components (Page, Navbar, List, Searchbar, Popover, Sheet, Button and the like). Express the prototype's colours, type and pane widths with Framework7's variables or a product class. Don't restyle Framework7's component classes, copy or patch Framework7, or wrap another kit.
- **Bundled locally.** Everything ships in the Vite build, with `notices.txt` listing every bundled package copy and its licence. Nothing loads from a CDN or another origin.
- **Keyboard.** Safari's default keyboard setting skips links, buttons and checkboxes without a `tabindex`: keep `src/main.js`'s Tab-order observer. Disable a Framework7 `Button` natively too (`src/attachments.js`).

## CI, previews and releases

`.gitlab-ci.yml` installs once, builds every app, runs the unit tests and runs each app's Storybook UI suite on merge requests and `main`.

**Not moved yet:** the dev-preview (`deploy-dev`, `deploy-dev-manual`), release (`wait-for-release`) and `update-vos` jobs. They came from `neocloud-common-ci`'s `dev-deploy` component, which expects one project per app, a GitHub release mirror per app and a per-app `update-vos` trigger. Until that is reworked for one repo with one version, the per-app `scripts/package_release.py`, `package_sealed.py` and `ci.py --job package` still describe the old flow. Don't assume an app deploys from a merge to `main`.

## Skills

Skills tell an agent how to do a kind of work. Which to reach for:

| Skill | Use it for | Lives in |
| --- | --- | --- |
| `neocloud-apps-skill` | The whole path of an app: requirements vault, SwiftUI prototype, Framework7 build, shipping to NeoCloud, comparing with the real Apple app. Read it before writing or reviewing any UI. | This repo: `.claude/skills/neocloud-apps-skill/` |
| `neoc-dev:neoc-dev` | The `neoc` runtime, NeoCloud native modules, Luau packages, and finding the right repo or catalogue entry. For `app/main.luau` and the NeoCloud APIs. | Claude Code plugin (per user) |
| `f7-prototyping:f7-prototyping` | Throwaway Framework7 v8 CDN mockups checked in headless Chrome. Not for app code: apps here are Framework7 v9 with Svelte. | Claude Code plugin (per user) |
| `figma:figma-swiftui` | Moving a design between SwiftUI and Figma. | Figma plugin (per user) |
| `playwright-cli` | Driving a page to measure computed styles and boxes, and debugging the Playwright UI suites. | Per user |
| `chaos-monkey:chaos-monkey` | Finding the unhappy paths the `tests/browser/*.feature` suites miss and writing them as Gherkin scenarios. | Plugin (per user) |
| `deliver:deliver` / `constructicon:constructicon` | Planning and delivering a Jira ticket with approval. | Plugin (per user) |
| `code-review:code-review` | Reviewing a branch or MR before it merges. | Plugin (per user) |

Skills marked "per user" are not in this repo. If one isn't available, say so and carry on from this file and the skill that is in the repo. The [SwiftUI Prototyping Skill](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817) is a Confluence page, not an installed skill.

To add a skill for this repo, create `.claude/skills/<name>-skill/SKILL.md` (skills are named with a `-skill` suffix, never a prefix) and add it to the table above.
