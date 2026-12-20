---
type: requirements-index
status: "DRAFT"
---

# Skills product requirements

Skills keeps the skills NeoCloud's agents can be given: each a named bundle of text, a SKILL.md of instructions with
front matter (description, version, tags) and the files it refers to. People read, write and organise them; agents list
them and read them by name. It is for the people who run agents on a VOS node and shape how those agents work.

## Objective

A person can see every skill, find one, read it exactly as an agent will receive it, and add, change or remove skills
and their files with no risk of losing work by accident; agents can list the skills and read any one by name.

## Stories

- [Browse skills](stories/001-browse-skills.md) (Must have)
- [Read a skill and its files](stories/002-read-a-skill.md) (Must have)
- [Find a skill](stories/003-find-a-skill.md) (Should have)
- [Add a skill or a file](stories/004-add-a-skill.md) (Must have)
- [Rename a skill or a file, and remove a file](stories/005-edit-a-skill.md) (Must have)
- [Keep or discard unsaved changes](stories/006-keep-or-discard-changes.md) (Should have)
- [Delete a skill](stories/007-delete-a-skill.md) (Must have)
- [Recover from a failure](stories/008-recover-from-a-failure.md) (Should have)
- [List skills as an agent](stories/009-list-skills-as-an-agent.md) (Must have)
- [Read a skill as an agent](stories/010-read-a-skill-as-an-agent.md) (Must have)
- [Edit a file](stories/011-edit-a-file.md) (Must have)
- [Browse by tag](stories/012-browse-by-tag.md) (Should have)
- [Copy a file's text](stories/013-copy-skill-text.md) (Could have)
- [Give a skill the whole window](stories/014-give-a-skill-the-whole-window.md) (Should have)

## Designs

- [Skills](designs/001-skills.md): the screens, from the SwiftUI prototype in `prototype/`
- [Skills API](designs/002-skills-api.md): the operations agents use

## Decisions

- [Files is the nearest iOS 18 app, in the house's three columns](decisions/001-files-is-the-nearest-ios-app.md)
- [A skill opens on its details and files; a file's text is one step in](decisions/002-a-skill-opens-on-its-details-and-files.md)
- [Rendered or exact text is a way of viewing, chosen in ⋯](decisions/003-rendered-or-exact-is-a-way-of-viewing.md)
- [Deleting a skill or a file asks first](decisions/004-deleting-asks-first.md)
- [Results show where they happen: no toasts, no banners](decisions/005-results-show-where-they-happen.md)
- [The editor takes the whole window](decisions/006-the-editor-takes-the-whole-window.md)
- [A failure changes the list, not the screen](decisions/007-a-failure-changes-the-list-not-the-screen.md)
- [A file keeps the skill's Full Screen, and the phone's Library steps in](decisions/008-a-file-keeps-the-skills-full-screen.md)

## Non-functional requirements

- **Sizes.** Works on iPhone in portrait and on iPad in portrait and landscape, and in a browser window down to 320
  points wide; nothing scrolls or scales sideways at any width, and pinch zoom isn't needed to read anything.
- **Light and dark.** Every screen in both, following the system, changing at once without a reload.
- **Responsiveness.** Choosing a skill, a file or a tag shows it within about a third of a second on a node that answers;
  typing in search narrows the list on each character.
- **Touch and keyboard.** Every control is at least 44 by 44 points to touch; everything can be reached and used from a
  hardware keyboard, with Escape leaving a sheet or the editor as Cancel would.
- **Assistive technology.** Every control has a name a screen reader speaks; pictures that only decorate are not spoken.
- **Contrast.** Text meets 4.5:1 and large text and symbols 3:1 against what is behind them, in both appearances, except
  where the system's own secondary colours fall short (see the design's known limits).
- **No data loss.** Nothing typed is lost to a refused save, a stray gesture or a failed connection.
- **Same text as agents.** What the person reads is byte for byte what an agent receives.

## Assumptions

- Skills live on the node and are shared by every person and agent on it; there are no per-person skills.
- Files are text. Binary files are out of scope.
- An agent given a skill keeps the copy it was given; changes reach only later requests.
- One person edits a file at a time; when two do, the later save wins (no merge).

## Out of scope

- Version history, undo after save, and a Recently Deleted folder.
- Assigning skills to agents (that is the Assistants app's job).
- Folders of skills, and sharing skills between nodes.
- Binary files, images and attachments inside a skill.

## Open questions

- Should a save that would overwrite someone else's newer save warn first? (Today the later save wins; story 008 covers
  only refusals the node makes.)
- Should deleting a skill be recoverable for a while, as Files' Recently Deleted is? That would let deletion stop asking
  (decision 004).
- The prototype's secondary text (descriptions, footers, line numbers) is iOS's own secondary colour, 3.3 to 3.4:1 in
  light: whether the house darkens it, for every app, is open (the design's known limits).

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- [NeoCloud app migration (NEOC-580)](https://flying-dice.atlassian.net/browse/NEOC-580)
- House style: `packages/shell/STYLE-GUIDE.md`
