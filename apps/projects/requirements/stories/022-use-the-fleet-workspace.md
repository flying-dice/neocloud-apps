---
type: story
status: "VERIFIED"
importance: "Must have"
---

# Use the Fleet Projects workspace

As a person using Projects on a phone or tablet, I want the approved Projects
layout with native-feeling iOS controls, so that I can move between my board, issues and
pages in the same workspace.

## Acceptance criteria

- At iPad width the project sidebar stays visible beside the project with a
  three-lane board. On iPhone the sidebar opens from the toolbar and the next
  board lane peeks within the horizontally scrolling board.
- Keyboard and touch each reach the project sidebar, Board, Issues, Pages,
  add controls, and card moves. A move can be undone from its announcement.
- Cancelling a dirty page editor or New Project form offers Keep Editing and
  Discard Changes. Failed saves and incoming agent changes preserve draft text.
- While the workspace loads, each pane shows placeholders for its rows, heading,
  view selector and lanes in the places they will take, with one spoken status.
  A first load that fails shows the failure and Try Again, with no placeholders left.
- Closing an issue or the New Issue sheet returns focus to the card or button
  that opened it. A breakpoint change that hides the focused control moves focus
  to the control that takes its place.
- Menus, the sheet and the delete confirmation can be dismissed or replaced while
  they open or close, without losing the next control's state.
- The packaged app loads Framework7 Svelte and its icon font from the app origin
  at both /apps/projects/ and /apps/projects, and works without a runtime package
  install. Its notices list every bundled package with its licence.

## Related

- [Keep or discard unsaved changes](014-keep-or-discard-changes.md)
