# Working in the NeoCloud apps monorepo

One Bun workspace holds the NeoCloud launcher and every app that runs in it. Keep this the only `AGENTS.md`. Each app's `README.md` and `requirements/stories/` hold what is specific to it.

## Where things are

| Path | What it is |
| --- | --- |
| `apps/<name>/` | One app: `app/` (manifest `neocloud.json` and Luau entry), `src/` (the UI), `requirements/stories/` and `requirements/prototype/`. |
| `apps/desktop/` | The launcher, app id `apps`: the Home Screen that opens every registered app in a window. |
| `packages/ui/` | `@neocloud/ui`: the shared iOS frame styles (`@neocloud/ui/ios.css`). Change it here once, for every app. |
| `packages/kit/` | `@neocloud/kit`: NeoCloud's component kit, Lit web components (`nc-*`) and their `NC*` classes, and the Svelte patterns Chats and Assistants use. |
| `packages/shell/` | `@neocloud/shell`: the app shell as framework-neutral custom elements (`nc-app`, `nc-stack`, `nc-screen`, `nc-list`, …) on the kit, and the Notes blueprint its demos share. Its `STYLE-GUIDE.md` is the house look: read it before designing or reviewing any screen. |
| `packages/pwa/` | `@neocloud/pwa`: what makes an app installable (manifest, icons, page head) as a Vite plugin, `neocloudApp()` (an app's whole Vite config), and the icon generator. |
| `packages/tooling/` | `@neocloud/tooling`: the prototype spec tools (`prototype-spec/`) and their Playwright config. |
| `packages/docs/` | `@neocloud/docs`: the developer docs, one Storybook: getting started, the guidelines, every shell element and NC kit component, and the patterns. Not used to align designs with the product: the UI spec does that. |
| `templates/app/` | The starter for a new app. Copy it to `apps/<name>`. |
| `.claude/skills/neocloud-apps-skill/` | The skill for making an app here. See [Skill](#skill). |

Folder names are the app ids, except `desktop`, whose id is `apps`. The apps are `agents`, `assistants`, `chats`, `containers`, `desktop`, `dns`, `keychain`, `notebooks`, `notes`, `pages`, `processes`, `projects`, `pwadebug`, `services`, `skills`, `terminal` and `todos`. `pwadebug` holds the reference install configuration and the tools for debugging installed web apps (see its README). `notes-vanilla`, `notes-svelte`, `notes-react` and `notes-vue` are the same Notes demo built on `@neocloud/shell` in each framework (see packages/shell's README).

## Commands

Run `bun install` once at the root. Then, from the root or an app folder:

- `bun run build` (root builds every app; in an app folder, only that app).
- `bun run dev` in an app folder for its dev server.
- `bun run docs` at the root serves the developer docs (`packages/docs`) on port 6006; `bun run --filter @neocloud/docs check` there checks every story renders, in light and dark, against a served build.
- `bun run spec:extract` in an app folder with a prototype spec (`requirements/prototype/spec/screens.json`) opens each listed screen of the SwiftUI prototype in the Simulator and writes its controls and texts, with their frames, to `requirements/prototype/spec/<device>/` (`packages/tooling/prototype-spec`). `bun run test:spec` builds the web app and checks each screen against that spec in Playwright, with the API answered by `tests/spec/fixtures.js` (the prototype's sample data); reports go to `build/spec/`. When the implementation needs a control the prototype lacks, add it to the prototype and extract again.
- `bun run deploy:dev` deploys the apps changed since `origin/main` to the dev namespace on vos-dev, as the pipeline does. `bun run deploy:dev -- agents dns` deploys named apps, `bun run deploy:dev:all` every app, `bun run deploy:main` the same to the main namespace (bare app ids, listener 8443; the CI job `deploy-main` is manual), and `--dry-run` or `--seal-only` stop before the upload. It reads `VOS_DEV_HOST` and `NEOCLOUD_API_TOKEN` from `.env` (copy `.env.example`; `.env` is gitignored).


Dependency versions are pinned once, in `workspaces.catalog` in the root `package.json`. Apps declare `"catalog:"`. Change a version in the catalog and run `bun install`; never put a version range or a different pin in an app.

## Working rules

- **Start from the requirements.** Every product change starts in the app's `requirements/stories/`, read before implementation files. The SwiftUI prototype is in `requirements/prototype/`. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).
- **Design before UI.** For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. When the design and the house style disagree, the design wins.
- **Migration approval.** For the [NeoCloud app migration](https://flying-dice.atlassian.net/browse/NEOC-580), present one review packet for all 15 product apps (stories, the prototype, open design decisions). Record the product owner's explicit approval and the packet link in NEOC-580 before starting any implementation in the batch.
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

## CI and releases

`.gitlab-ci.yml` installs once, builds every app, and runs the UI spec of each app that has one (its build checked screen by screen against its SwiftUI prototype) on merge requests and on `main`. An app that gets a prototype spec is added to the `spec` matrix.

On `main`, a `pages` job publishes the developer docs (`packages/docs`) as the GitLab Pages site: http://pages.beluga-sirius.net/flying-dice/nc/neocloud-apps.

The whole repo carries one version, and a release covers every app. Release publishing runs from this repo's pipeline, not from a project per app.

**Dev previews.** A merge request, or a push to `main`, deploys the apps it changed to the shared `dev~<app>` namespace on vos-dev (every app when `packages/`, the lockfile or the CI file changed). Each app is sealed into one package (`.app.ntar`) by the pinned `neoc` CLI, from its `app/` folder and its build, and that package is uploaded; the job then waits until the dev listener serves the new revision. An app with no `loom.config.luau` gets a default one, and an app whose loom config allows a native module (`bollard`, `keyring`, `agent_client_protocol`, `hyper` and the others pinned in `scripts/deploy.mjs`) gets that module's library inside its package. Only the Keychain app holds the `keyring` grant: other apps ask it for a secret through its `secrets_get` export. The jobs run `scripts/deploy.mjs`, the same script as `bun run deploy:dev`. To deploy by hand from CI, run a pipeline on a branch from the web UI with `DEV_APPS` set (app folders, or `all`) and play `deploy-dev-manual`. An app's last deploy replaces its previous one, and `NEOCLOUD_API_TOKEN` and `VOS_DEV_HOST` are group variables.

## Skills

For the look of any screen built on `@neocloud/shell` or `@neocloud/kit`, use `.claude/skills/neocloud-design-guide/`: how to use the developer docs (`packages/docs`) and the style guide, and how to change them. When something has no pattern, propose one to the user and wait for their decision: never add or change the guidance on your own accord.

For making, changing or reviewing an app, use `.claude/skills/neocloud-apps-skill/`: stories, SwiftUI prototype, Framework7 build and comparing with the real Apple app. Read it before writing or reviewing any UI.
