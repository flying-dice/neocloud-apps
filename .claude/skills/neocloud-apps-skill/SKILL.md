---
name: neocloud-apps-skill
description: Make house-style apps end to end. Product requirements vault, then a Swift prototype that renders the design, then a Framework7 v9 (iOS 26, Liquid Glass) web app shipped to NeoCloud as a release archive. Use when asked to design, prototype, build, restyle, release or fix a NeoCloud app, a Framework7 app, an "Apple-style" or "iPadOS-style" web app, the NeoCloud desktop, or anything in flying-dice/neocloud-*; also for requirements vaults (requirements/) and Swift prototypes of a screen.
---

# NeoCloud apps (house style)

> **In the monorepo.** This copy lives in `neocloud-apps/.claude/skills/neocloud-apps-skill/`. Every app is a folder under `apps/`, built with Svelte and Vite on Framework7 Svelte (see the repo's root `AGENTS.md`, which wins where it disagrees). Parts of this skill that describe a CDN `app/public/index.html`, one GitLab project per app or per-app release tags are from before the move: keep the design and house-style rules, and take structure, commands and releases from `AGENTS.md`.

One skill for the whole path of a house-style app:

1. **Requirements.** A linked Markdown vault (`requirements/`): stories, decisions, index. See [requirements](references/requirements.md).
2. **Prototype.** A single-file SwiftUI prototype that proves the design and renders every design image. See [prototypes](references/prototypes.md).
3. **Build.** A Framework7 v9 app (CDN, iOS theme, Liquid Glass) over a Luau backend. Follow the [house style](references/framework7-house-style.md); it lists hard-won rules, so read it before writing or reviewing any UI.
4. **Ship.** A `.tar.gz` of the app directory, published as a GitLab or GitHub release and installed from the NeoCloud catalog. See [NeoCloud](references/neocloud.md).
5. **Compare and refine.** Put the app beside the real Apple app it echoes, at the same size and state, and work through the differences until it matches. See [comparing](references/framework7-house-style.md#compare-against-the-real-app).

Steps 1 and 2 are product design and stay separate from the implementation (step 3). Step 3 implements the design; it doesn't redesign it. Skip steps 1 and 2 only when the user asks for a quick change to an existing app.

**When the design and the house style disagree, the design wins.** A design page (from step 2) is a decision about this product; the house style is the default for whatever the design leaves open. Note each place you followed the design over the house style in your report.

## Principles

- **The platform first.** Use Framework7's own components (Navbar, Searchbar, List, Panel, Popover, Toolbar, Dialog, Sheet, Toast) and their Liquid Glass. Write custom CSS only for layout, or for what Framework7 has no answer for (home-screen icons, window chrome). Never hand-roll glass or override Framework7's material.
- **Match the real thing.** The reference is the Apple app as it ships today (iOS/iPadOS 26). When asked how something should look, find or ask for a screenshot of the real app, and compare at the same size and state.
- **The same at every size.** Type sizes, gaps and surfaces stay the same across breakpoints; only the layout changes (columns, drawer).
- **Measure, then say.** Check a claim with a script that drives the page (playwright-core) and reads computed styles and boxes, in light and dark, before reporting it fixed. Look at the screenshot too.
- **Ship small, ship often.** Each fix goes out as a tagged release; the catalog deploys it. Tell the user the version and that a reload picks it up.

## Starting a new app

- **a.** Copy `templates/app/` to `apps/<app>/`, rename the package to `@neocloud/<app>` in its `package.json`, fill in `app/neocloud.json`, and add the app to the CI matrix in `.gitlab-ci.yml`. For a trial or spike use a scratchpad folder, not the repo.
- **b.** Write the backend in `app/main.luau` and the UI in `src/` (the Vite build writes `app/public/`). Start the UI from the template's sidebar / list / detail shell when the app is a library of things; for a single-surface tool (a calculator, a timer) start from an empty page instead (see [layouts](references/framework7-house-style.md#layouts)).
- **c.** Test it on a scratch node (see [NeoCloud → test locally](references/neocloud.md#test-locally)), in light and dark, at phone and iPad sizes.
- **d.** Open a merge request against `neocloud-apps` `main`. Releases and the node install flow are being reworked for the monorepo (root `AGENTS.md`, CI section): don't tag or create a new GitLab project for the app.
- **e.** To appear on the NeoCloud desktop, bind its registry (see [NeoCloud → the desktop](references/neocloud.md#the-desktop)).

## Working rules

- **Commits** to this repo and NeoCloud are made as `fd-shockwave-bot <shockwave@flying-dice.com>`, only when the user asks or when releasing a fix they asked for. End messages with the session's attribution lines.
- **Secrets:** a token the user pastes goes straight into the node through the API (never echoed into files or commits). Tell them to rotate it once the demo is done.
- **Scratch output** (screenshots, test scripts, scratch nodes' data) goes in the session's scratchpad, never in the repo.
- **Don't** read an app's implementation to judge its requirements or prototype, and brief reviewers the same way.
