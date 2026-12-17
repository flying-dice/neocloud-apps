# Working in a NeoCloud app

Start every product change in the [requirements vault](requirements/index.md). Read the relevant stories, decisions and acceptance criteria before opening implementation files. For a port, transfer the source vault and record product clarifications there. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).

For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. Follow the [SwiftUI Prototyping Skill](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817).

Build web UIs with Svelte and Vite on [Framework7 Svelte](https://framework7.io/svelte/introduction.html) in the iOS theme, as the starter does ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)):

- **Exact versions.** `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly in the workspace root's `package.json` catalog. Change them only with the Apps launcher.
- **Setup.** `src/main.js` mounts with Svelte 5's `mount`, uses Framework7's lite core and `Framework7.use(Framework7Svelte)`, and imports only the component modules and stylesheets the app uses. `src/App.svelte` renders an `App` with `theme="ios"`.
- **Real Framework7 controls.** Use Framework7 Svelte's components (Page, Navbar, List, Searchbar, Popover, Sheet, Button and the like). Express the prototype's colours, type and pane widths with Framework7's variables or a product class. Don't restyle Framework7's component classes, copy or patch Framework7, or wrap another kit. Record material differences from the prototype in a design note.
- **Bundled locally.** Everything ships in the Vite build, with `notices.txt` listing every bundled package copy and its licence. Nothing loads from a CDN or another origin.
- **Keyboard.** Safari's default keyboard setting skips links, buttons and checkboxes without a `tabindex`: keep `src/main.js`'s Tab-order observer. Disable a Framework7 `Button` natively too (`src/attachments.js`).

[Design note: the Framework7 starter](requirements/designs/001-framework7-starter.md) explains the starter's choices.

## NeoCloud app migration approval

For the [NeoCloud app migration](https://flying-dice.atlassian.net/browse/NEOC-580), prepare each app’s OS 27 SwiftUI prototype and independently reviewed iPhone and iPad baselines. Present one review packet for all 15 product apps, with the requirements, baseline screenshots and open design decisions. Record the product owner’s explicit approval and the approved packet link in NEOC-580 before starting any app implementation in the batch. Independent review establishes readiness for the product owner’s decision. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).

Use GitHub Actions to build and publish release archives. Verify an install on a scratch NeoCloud node with the permissions declared in the app manifest before registering an app in the shared catalog.

## Preview on vos-dev while you work

`bun run dev:remote` (or `node <template>/scripts/dev-remote.mjs <app repo>`) rebuilds the app on every save, deploys it to `dev~<app>` on vos-dev and reloads every open page of it, so a phone on the tailnet shows the change at `https://vos-dev.beluga-sirius.ts.net:8444/apps/<app>/`. It needs the node's API token in `NEOCLOUD_TOKEN` or `~/.neocloud/token`, and the `neocloud` CLI on PATH (on Windows, inside WSL). Production on 8443 is untouched; releases still go through CI and the hourly updater.

## Before you push: run CI locally

Run `bun run ci` before every push. The GitHub workflows call the same `scripts/ci.py`, so it runs exactly what CI runs: cheapest step first, stopping at the first failure. It ends with a “Ran locally” summary: the commit, then each step as pass, FAIL or skipped with the reason. `bun run ci -- --help` lists the flags that run one job or one browser.

- **On Windows**, the host run covers install, build, checks and packaging. Run the Linux browser checks (chromium **and** webkit, as CI does) and the sealed packaging in WSL 2. Use a clone in the Linux file system (`git clone -c core.autocrlf=input <url> ~/src/<repo>`) so files keep LF line endings: a CRLF checkout breaks scripts with `bash\r`. If WSL lacks Playwright’s system libraries and you can’t install them with sudo, run `bun run ci -- --docker`. The browser checks then run in the official Playwright image that `tests/browser/requirements.txt` pins.
- **Push once.** If CI still fails, reproduce the failure locally before you fix it. Don’t debug by pushing.
- **A red push holds the deployment.** The hourly vos-dev updater installs a GitHub release only if the tag’s commit is `main` HEAD and push CI for `release.yml` and `browser.yml` succeeded on it. Svelte apps also need the built release assets. So a red push means the deployment doesn’t update.
- **Declare the CI environment once.** Node is in `.nvmrc`, Python in `.python-version`, browser test packages in `tests/browser/requirements.txt`, and the steps and pinned downloads in `scripts/ci.json`. The workflows keep only triggers, permissions, the matrix, secrets, artifacts and release publishing. `scripts/ci.py` is identical in every NeoCloud app: change it in `neocloud-app-template`, then copy it.
- **Boy-scout.** Process fixes a change runs into, such as a flaky step, a missing pin or a stale instruction, stay in that change.
