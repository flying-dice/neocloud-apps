---
name: neocloud-apps-skill
description: How a NeoCloud app is built, end to end. User stories (what the person achieves, no interface), then a SwiftUI prototype for iPhone and iPad that is the design, then the web UI in Svelte on the house shell (@neocloud/shell, as apps/notes-svelte), checked screen by screen against the prototype, over a Luau backend deployed to NeoCloud. Use when asked to make, design, prototype, build, rebuild, restyle, review or fix any app in apps/, or to bring an app up to the house way of building; also for requirements (requirements/stories/) and SwiftUI prototypes of a screen.
---

# Building a NeoCloud app

Every app in `apps/<name>/` is built the same way, and `apps/` holds only apps built this way. This skill describes
that way. Two tools in `apps/` are exceptions, built their own way: the launcher (`apps/desktop`), the frame apps open in, and
`apps/pwadebug`, the tool for debugging how web apps install. An app built any other way is rebuilt to this way, starting
from its stories.

| Part | Where | What it is |
| --- | --- | --- |
| Requirements | `requirements/` | The vault: the index, stories (what a person achieves, and why; no interface), decisions and designs. [requirements](references/requirements.md) |
| Prototype | `requirements/prototype/` | The design: a SwiftUI app for iPhone and iPad that shows how, and the only source of its images. [prototypes](references/prototypes.md) |
| Web UI | `src/` | Svelte on `@neocloud/shell`, built from the prototype. [web UI](references/web-ui.md) |
| UI spec | `requirements/prototype/spec/`, `tests/spec/` | The web UI checked against the prototype, screen by screen. [web UI → the spec](references/web-ui.md#the-ui-spec) |
| Features | `tests/features/` | What a person does, as Gherkin scenarios per story, passed on the prototype and then the web UI. [web UI → the features](references/web-ui.md#the-features) |
| Backend | `app/` | The manifest and the Luau handler, deployed to NeoCloud. [NeoCloud](references/neocloud.md) |

## The path

1. **Requirements.** Write or revise the vault: the index, the stories, the decisions. The stories are the app's
   ambitions for its end state, whatever the backend does today.
2. **Design.** Build the prototype until it satisfies every story it can show, on the iPhone and iPad simulators, in
   light and dark. Verify it, get an independent review, capture the images and the spec, and write the design page.
3. **Build.** Implement the prototype in the web UI on the shell, and the routes it needs in the backend. The build
   implements the design; it doesn't redesign it.
4. **Check.** `bun run check`, `bun run features:prototype`, `bun run test:spec`, and the app running live on the simulators, beside the prototype
   and the iOS 18 app it is nearest to. Then `bun run neoc2:stage -- --target dev <name>` at the root checks that the
   host takes it. Only a person deploys, with `bun run neoc2:deploy` ([deploying](references/neocloud.md#deploying)).

Steps 1 and 2 are product design and stay separate from the implementation. Skip them only when the user asks for a
quick change to an app that is already built this way.

## The rules

- **The look is the house style.** `packages/shell/STYLE-GUIDE.md`, and the developer docs (`packages/docs`, `bun run
  docs`). Use `.claude/skills/neocloud-design-guide/` for any screen decision, and name the rule a difference breaks.
- **iOS 18 settles open questions.** Where the style guide doesn't decide something, do what iOS 18 does, shown on the
  iOS 18.6 simulator (Contacts, Reminders, Files and Settings are installed; Mail and Notes aren't, so an answer only
  they could show is unproven: say so), not from memory.
  The house decisions stand where iOS 18 differs: one solid bar with small titles, the primary action top right in the
  bar, no bottom toolbar for one or two actions, no toasts.
- **The design wins for its app.** Where the app's prototype and the style guide disagree, follow the prototype and
  say so in the app's README.
- **Seek, don't add.** When a screen needs something the shell, the docs or the style guide doesn't have, name the gap,
  propose it, and wait for the user's decision. Never add or change a pattern, rule or shell element on your own accord.
- **Stories carry no interface.** How the person does something is the design's job, never the story's.
- **Svelte, on the shell.** The shell's elements first (`nc-app`, `nc-stack`, `nc-screen`, `nc-list`, `nc-row` …), the
  kit's where the shell has none (sheets, alerts, the iPad split view). No other component library, no restyling of the
  elements' insides.
- **NeoCloud's names.** `nc-*` elements, `NC*` classes, `--nc-*` variables, `@neocloud/kit`. No `ui-*` or Apple-derived
  names for our own things.
- **Prevent, don't patch.** For a visual glitch, find the platform-level cause and remove it; don't stack workarounds
  that paint over it.
- **Measure, then say.** Check a claim by driving the page and reading boxes and computed styles, in light and dark,
  and look at the screenshot, before reporting it fixed.
- **Shared code goes in `packages/*`.** If two apps need it, it belongs in the shell, the kit, `@neocloud/pwa` or
  `@neocloud/tooling`.

## Starting an app

1. Copy `apps/notes-svelte` to `apps/<name>/` (the folder name is the app id). Rename the package `@neocloud/<name>`,
   set the title in `index.html` and `vite.config.js`, write `app/neocloud.json`, have `app/main.luau` register the app
   [on the launcher](references/neocloud.md#on-the-launcher), and add the folder to `APPS` in `scripts/neoc2-stage.mjs`.
2. Make its icon: `bun run icons` with an icon name the generator knows (`packages/pwa`'s README).
3. Write the vault (from `assets/vault/`), then the prototype, then replace the Notes demo in `src/` with the app.
4. Add `tests/spec/` and `playwright.spec.config.js`, and the app to the `spec` matrix in `.gitlab-ci.yml`.

## Working rules

- **Commits** only when the user asks, as Conventional Commits whose description says what a person gains
  (AGENTS.md). End messages with the session's attribution lines.
- **Secrets** never go in files or commits. A token the user pastes goes straight to where it's used.
- **Scratch output** (screenshots, measuring scripts, extracted data) goes in the session's scratchpad, never the repo.
- **Show running work live** in Claude's Simulator panel: the iPhone 17 Pro on iOS 27, and the iPad (7th generation).
- **Every visual change ships with a video demo** on its merge request, recorded on the iPhone 17 Pro, and on the iPad
  for iPad layouts, so it can be approved from the video (AGENTS.md, "A video demo for every visual change").
- **Don't read the implementation to judge the design.** Reviewers of stories and prototypes get the stories, the
  prototype and the style guide, not `src/` or `app/`, and not your conclusions.
