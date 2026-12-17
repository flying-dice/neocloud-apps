# Working in a NeoCloud app

This is the starter. Copy it to `apps/<name>`, then read the [root AGENTS.md](../../AGENTS.md) (rules, commands, CI, skills). The text below is what each new app inherits.

Start every product change in the [requirements vault](requirements/index.md). Read the relevant stories, decisions and acceptance criteria before opening implementation files. For a port, transfer the source vault and record product clarifications there. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).

For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. Follow the [SwiftUI Prototyping Skill](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817).

Build web UIs with Svelte and Vite on [Framework7 Svelte](https://framework7.io/svelte/introduction.html) in the iOS theme, as the starter does ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)):

- **Exact versions.** `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly in the workspace root's `package.json` catalog. Change them only with the Apps launcher.
- **Setup.** `src/main.js` mounts with Svelte 5's `mount`, uses Framework7's lite core and `Framework7.use(Framework7Svelte)`, and imports only the component modules and stylesheets the app uses. `src/App.svelte` renders an `App` with `theme="ios"`.
- **Real Framework7 controls.** Use Framework7 Svelte's components (Page, Navbar, List, Searchbar, Popover, Sheet, Button and the like). Express the prototype's colours, type and pane widths with Framework7's variables or a product class. Don't restyle Framework7's component classes, copy or patch Framework7, or wrap another kit. Record material differences from the prototype in a design note.
- **Bundled locally.** Everything ships in the Vite build, with `notices.txt` listing every bundled package copy and its licence. Nothing loads from a CDN or another origin.
- **Keyboard.** Safari's default keyboard setting skips links, buttons and checkboxes without a `tabindex`: keep `src/main.js`'s Tab-order observer. Disable a Framework7 `Button` natively too (`src/attachments.js`).

[Design note: the Framework7 starter](requirements/designs/001-framework7-starter.md) explains the starter's choices.

## Preview on vos-dev while you work

`bun run dev:remote` (or `node templates/app/scripts/dev-remote.mjs apps/<app>`) rebuilds the app on every save, deploys it to `dev~<app>` on vos-dev and reloads every open page of it, so a phone on the tailnet shows the change at `https://vos-dev.beluga-sirius.ts.net:8444/apps/<app>/`. It needs the node's API token in `NEOCLOUD_TOKEN` or `~/.neocloud/token`, and the `neocloud` CLI on PATH (on Windows, inside WSL). Production on 8443 is untouched; releases still go through CI and the hourly updater.
