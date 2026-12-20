# Skills

Read, write and organise the skills NeoCloud's agents can be given: each a SKILL.md of instructions and the files it
refers to, kept as iOS 18 Files keeps a folder of documents. App id `skills`. Rules and commands are in the
[root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (`xcodegen` there, then build `SkillsPrototype`;
`-selftest` checks the model's rules), and the web UI is built from it on `@neocloud/shell`, laid out as
`apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen. Start at
[`requirements/index.md`](requirements/index.md): the stories, the decisions and the
[design](requirements/designs/001-skills.md).

- `bun run dev` for the dev server (`SKILLS_API_ORIGIN=https://<node>` answers `/api` from a node's Skills app),
  `bun run build` for the release build, `bun run check` to type-check.
- `bun run spec:extract -- --udid <simulator>` writes the prototype's spec and screenshots to
  `requirements/prototype/spec/<device>/`; `bun run test:spec` builds and checks every screen, with the API answered by
  `tests/spec/fixtures.js` (the prototype's sample data); reports and the web's screenshots go to `build/spec/`.
- `bun run deploy:dev -- skills` (from the root) deploys it to the dev namespace.
- `app/`: the manifest (`neocloud.json`) and the Luau backend (`main.luau`), unchanged by the move onto the shell.

## How it's built

The Library › a place's skills › a skill › one of its files, in shell stacks; on iPad the kit's split view with three
columns (below). `src/store.svelte.ts` holds the state and the calls to the backend, `src/model.ts` the rules (sorting,
tags, search, names, paths, limits, front matter), as the prototype's `Model.swift`. New Skill, Rename Skill, New File
and Rename File are one kit `nc-sheet` (`FormSheet`), the editor a full-screen `nc-sheet` (`Editor`), the questions
`nc-alert-controller`s (action sheets on iPhone, popovers from ⋯ on iPad), and the empty, failed and no-results lists
`nc-content-unavailable-view`.

The shell has no rows of the prototype's shape, nor a Markdown or source reader, so these are Skills' own, from kit atoms:

- `TwoLines`: a skill's row, its name over one line of grey subheadline, each cut to its line (rule 11). The shell's
  `subtitle` row draws a caption under the title and wraps it.
- A file's row is an `nc-row` given the kit's `NCListContentConfiguration.cell()` (`contentConfiguration`): the symbol
  in a 28 pt column, the path on one line cut in the middle over its kind and length, so the kit aligns the separator
  to the text (84 pt), as UIKit does.
- `SourceView`: a file's exact text with line numbers; a long line wraps after slashes and keeps its number.
- `Markdown`: Chats' renderer (the kit's `renderMarkdown`), with links breakable after each slash and not underlined.
- The skill's Details rows: label and value side by side, as SwiftUI's `LabeledContent`; a value that doesn't fit beside
  its label goes under it, as wide as its widest line with its lines aligned to its end.
- `App.svelte` draws every row's separator as the kit's hairline at the foot of a 1 pt box: the kit's own, a box a
  hairline tall, vanishes in Chromium at a 3x scale wherever a row ends less than half a point past a whole point. To
  move into the kit's list cell.

## Where the design overrides the style guide

- On iPad, a file's page keeps Edit as its outermost action; Add Skill stays on the skill's own page and on "No Skill
  Open" (rule 20 applies to the item, not to a page inside it).
- The editor's line and character count sits at its foot as plain text on the page's ground, not in a toolbar.
- The list's group sits 20 pt under the search field, as the prototype's (its `contentMargins`), not the 35 pt a group
  without a header gets (`--nc-m-list-grouped-section-spacing` on the section).

## On iPad

Skills lays out as iPadOS Notes (rule 19): the Library, the list and the open skill. The Library is hidden at rest (the
list's sidebar button shows it), and the skill's expand arrows hide the list so the skill fills the window; a file
opened from the skill keeps the arrows beside its back button (story 014, decision 008). Add Skill sits top right of the
rightmost panel, the skill or "No Skill Open".

## Not verified yet

- Story 001's "current after reconnecting" reloads on `online` and when the app comes back to the front; unproven
  against a real node.
- Checked in Chromium at the iPhone 16 Pro's and the iPad (7th generation)'s sizes, and against the prototype's spec
  on iPhone; not yet run live in Safari on the simulators.
