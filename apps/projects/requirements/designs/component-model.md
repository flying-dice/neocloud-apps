# Projects component model

IssueTag renders a type or priority with the product’s symbol, tone and label. Both the issue list and the IssueCard molecule use the same priority tag. IssueCard provides a named opener, context action and drag origin. IssueBoard assembles ordered lanes, counts and empty states. Board owns the drag lifecycle, selection, menu actions and drop handling.

The [card scenarios](../../tests/ui/issue-card.spec.js) check visible priority and type, the full spoken name, keyboard menu activation and drag feedback. [Board ordering](../stories/004-see-the-board.md) and [moves with Undo](../stories/006-move-an-issue.md) remain workspace responsibilities.

## Board layout

Use the workspace container width to arrange the three lanes. On phones the board scrolls sideways within the pane. On wider screens all lanes fit without scrolling. The [board checks](../../tests/ui/board.spec.js) cover the priority and creation order, an empty lane, drag feedback and both widths. The examples never persist a move.

Editor and reader sheets keep the workspace inert. A confirmation also makes the sheet behind it inert. Tab and Shift+Tab cycle inside the active surface, and cancellation restores the opener. Asking for a second form while the current one has unsaved edits presents the existing Keep Editing or Discard Changes choice.

See the [Phase 2 layout and interaction checks](phase-2.md).
