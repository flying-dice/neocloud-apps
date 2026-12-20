---
name: neocloud-design-guide
description: Use the NeoCloud design guidance (the developer docs Storybook in packages/docs, and the style guide) when designing, building or reviewing any screen of an app on @neocloud/shell or @neocloud/kit, and keep that guidance up to date. Use whenever a screen, list, bar, menu, search, sheet or layout decision comes up, when the user corrects how something looks or behaves, when the guidance is wrong, or when something needs a pattern the docs don't have yet.
---

# The NeoCloud design guidance

The house look and how to build it are written down once, in the developer docs, and every app follows them. This skill
is how to use them, and how to change them.

## Where it is

| What | Where |
| --- | --- |
| The rules, and why | `packages/shell/STYLE-GUIDE.md` (shown in the docs as Guidelines/Style guide) |
| The docs (one Storybook) | Published at http://pages.beluga-sirius.net/flying-dice/nc/neocloud-apps (GitLab Pages, from `main`). The source is `packages/docs`; `bun run docs` at the root serves it locally on port 6006 |
| Guides | `packages/docs/src/guides/`: Welcome, Getting started, Coming from SwiftUI, Frameworks, Screen anatomy, Composing lists, Style guide |
| Patterns (whole screens and flows) | `packages/docs/src/patterns/`: lists, detail pages, menus, search and empty states, swipe actions and context menus, edit mode and selection, sheets and alerts, the iPad split view, and whole apps (Notes, Mail, Contacts, Reminders, Settings) |
| Shell elements (`nc-*`) | `packages/docs/src/shell/`, source in `packages/shell/src/` |
| NC kit components (`nc-*`) | `packages/docs/src/kit/{atoms,molecules,organisms,templates}/`, source in `packages/kit/src/components/` |
| How to write a story | `packages/docs/CONVENTIONS.md` |

## Using it

Before designing or building a screen, read Guidelines/Style guide, Guidelines/Screen anatomy and, for any list,
Guidelines/Composing lists. Then find the pattern closest to the screen in Patterns and build from it:

1. Use the shell's elements (`nc-app`, `nc-stack`, `nc-screen`, `nc-bar-item`, `nc-action`, `nc-search`, `nc-list`,
   `nc-section`, `nc-row`, `nc-message-row`, `nc-section-index`, `nc-content`). Reach for a kit element (`nc-sheet`,
   `nc-alert-controller`, `nc-split-view-controller` …) only where the shell has no element, and keep the house look
   inside it.
2. Follow the pattern's placement: what goes in the bar and where, what sits under it, the ground, the row kinds.
3. When reviewing, check the screen against the style guide's rules one by one and name the rule a difference breaks.

When the design (an app's approved SwiftUI prototype) and the guidance disagree, the design wins for that app: note it in
the app's README.

## When there is no pattern, or the guidance is wrong: seek, don't add

The guidance changes only with the user's say-so. Never add a pattern, a rule or a new shell element, or change an
existing one, on your own accord, even when you are sure it is right.

When a screen needs something the docs don't cover, or you find the guidance wrong or contradicted by what ships:

1. **Stop and say so.** Name the gap or the conflict: what the screen needs, which page or rule it falls outside.
2. **Propose it.** Describe the pattern or rule you would add, and why: where it goes (a bar item, a list kind, a
   sheet), what it looks like, how it behaves, which shell element or kit component builds it, and where it would be
   written (which story file, which style-guide rule). Show it if you can (a scratch screenshot, not a committed file).
3. **Wait for the user's answer.** Build the screen with what the guidance already allows, or pause it, until they decide.
4. **Only then add it**, as below.

A correction the user gives you directly ("the search field needs space above it", "compose goes in the header") is
their decision: fix it, and record it in the guidance in the same change, saying so in your report.

## Adding to the guidance (once agreed)

Keep the three in step, in one change:

- **The rule:** `packages/shell/STYLE-GUIDE.md`, in its section, as the others are written: what to do; *Why:*; *Shell:*
  which element already does it. Remove or rewrite any rule it replaces, and the open question it answers.
- **The example:** a story in `packages/docs/src/patterns/` (a whole screen) or `src/shell/` (an element), with a JSDoc
  description saying when to use it, following `CONVENTIONS.md`. Screens use `screen()`; no device frames.
- **The behaviour:** if the shell should do it for every app, change the element in `packages/shell/src/` (or the kit
  in `packages/kit/src/`), and say what changed in its doc comment.
- Update a guide (Screen anatomy, Composing lists) if the change is about where things go.

Then check, from `packages/docs`:

```sh
bun run build-storybook -o <scratchpad>/storybook
python3 -m http.server 6050 --bind 127.0.0.1 -d <scratchpad>/storybook &
bun scripts/check-stories.mjs --url http://127.0.0.1:6050    # every story, light and dark: 0 failing
```

(The same recipe as `CONVENTIONS.md`: build into the session scratchpad, never the repo.)

Look at the new story's screenshot at phone size, in light and dark, before calling it done.
