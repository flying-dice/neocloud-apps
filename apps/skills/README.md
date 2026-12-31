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
- `app/`: the manifest (`neocloud.json`) and the Luau backend: `main.luau` has the routes and the data,
  `frontmatter.luau` reads SKILL.md's front matter.

It runs on [NeoC2's NeoCloud host](../../AGENTS.md#neoc2s-neocloud-host), with its own PostgreSQL database. Only a person
deploys it, with `bun run neoc2:deploy -- --target dev skills`.

## Front matter

The host has no YAML module, so `app/frontmatter.luau` reads the part of YAML that skills use. It never writes: a file is
stored exactly as it was sent, with its comments, its order and the fields the app doesn't know. It reads:

- `name: value` fields, and fields in fields by indentation, up to eight levels;
- plain values, and values in single or double quotes (with JSON's escapes) that end on their line;
- text over several lines under `|`, `|-`, `|+`, `>`, `>-` and `>+`;
- lists of plain or quoted values, on one line (`[a, b]`) or a line for each (`- a`), and `tags: a, b`;
- comments, and Windows line ends.

`true`, `false`, `null` and numbers have their types in `metadata.fields`. A number that would read differently afterwards,
such as `1.10`, stays text. `version`, `description` and tags are always text, as written.

Saving a SKILL.md with any other front matter is refused before anything is written, and the message names the line and what
to write instead: 501 for YAML that isn't supported here (anchors, tags, `{ }`, lists of fields, lists or quotes over
several lines), 400 for what is no YAML (such as a plain value with `: ` in it, or a field that is there twice). The editor
shows the message and keeps the draft. A text without two `---` lines at its top has no front matter, and can be saved.
The second has to start at the first column: an indented `---` is part of the text over several lines that it is in.

A SKILL.md that was stored with such front matter before can still be opened and corrected: `metadata.problem` says what
is wrong, and the skill's page shows it under Files.

## Not available on this host

- **The exports `skills_list` and `skill_files`** (`ipc://skills/…`), which Chats and Agents called: the host has no calls
  between apps. The same data is at `GET /api/agent/skills` and `GET /api/agent/skill?name=…`, for clients that can send
  HTTP requests. An app's backend on this host cannot.
- **YAML beyond the list above.**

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
