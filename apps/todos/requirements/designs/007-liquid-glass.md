---
type: design
status: PROPOSAL
---

# Todos with Liquid Glass quick entry (proposal)

This handover is for [issue #2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-todos/-/issues/2). Its main proposal against the [approved card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-03-migration-review/01-todos.png) is a single floating glass panel for quick entry. The other proposed differences are listed under What changes. Elsewhere the prototype aims to follow the card, the stories and [design 003](003-todos-os27.md), and review may still find gaps. **Not approved.** The current baseline stays authoritative until the product owner decides in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580).

The runnable prototype is [`prototype/Glass`](../prototype/Glass/project.yml) and the usability brief is [008](008-liquid-glass-brief.md). Captures, test runs and review findings belong in the [evidence report](009-liquid-glass-evidence.md). This page claims none of them.

**Prototype** marks behaviour the prototype's tests target. **Fixture** marks a launch flag standing in for a capability. **Judgement** marks a design choice still to be verified.

## What stays

| Area | Kept from the card and vault |
| --- | --- |
| Content | Five counted smart lists as tiles, My Lists with colour and count, rows with title, list (smart lists only), day and flag, and the Todo pane with title, Notes, Due, Flagged, List and Delete Todo. |
| Layout | Decision 007. Three columns from 900pt, two with a Lists button from 700, a stack below. Columns keep the card's 270 : 390 : 372 of 1032 and scale with the window. |
| Lists column | New List is a labelled row at the foot of Lists in every layout (story 007). Its sheet has Name and a colour, offered in turn and changeable. |
| Phone navigation | The Lists root omits Back. The prototype opens on Today with native Back (story 001). |
| Chrome | System navigation bars, sheets and alerts. No custom bar, blur or app-wide tint, so system Cancel keeps its own styling. |
| Workflows 001–010 | The rules in the stories and decisions, including sort order, smart-list defaults, Completed as the restore route, Delete List with Cancel leading, and the Due sheet. With no lists there is no composer (story 001). |

## What changes

| Change | Why | Traces to |
| --- | --- | --- |
| Quick entry floats in one `.glassEffect(.regular)` panel above the rows, sized to its contents and inset 12pt. The field and Add are flat inside it. The app adds no other glass, and system bars and buttons keep their own materials. | The issue asks for this comparison. Glass stays a control layer over solid content. Rows scroll beneath with the system scroll-edge effect. | Story 002, decision 006 |
| The destination is written above the field in primary text ("New Todo in Personal · Today") and stays while typing. | A prompt disappears on the first keystroke, and secondary grey over moving rows risks contrast. **Judgement** | Decision 006 |
| `-entry inline` shows the same controls on the solid bar. | Side-by-side evidence. It is a **Fixture**, not a setting. | Issue #2 |
| The Delete List alert has one primary title, "Delete “‹list›” and all its todos?", with no grey message. Cancel and the red Delete keep their system roles. | The native alert message measured about 3.1:1 in light and dark in an independent check. **Judgement** | Story 008 |
| The Due sheet stages every choice, including Clear Date, and shows the staged day or "No date". Only Save commits. | Story 005 says Cancel keeps nothing. | Story 005 |
| Undo Delete sits above the entry on a solid fill with Dismiss and ⌘Z. For the study it stays until dismissed or superseded. | Story 006 asks for at least 10 seconds. The open question on duration stays open. **Judgement** | Story 006 |

Proposed visuals, separate from approved tokens. The 24pt panel radius, 12pt inset, primary semibold destination line, blue checkboxes from the system accent, list colours in the story 007 order, and the solid secondary fill behind Undo and the banner. None of these change an approved token.

Proposed wording, separate from approved criteria. "New Todo in ‹list›", "· Today", "· Flagged", the prompt "Type a new todo", "No date" in the Due sheet, the alert title above, the banner "“‹title›” wasn’t added." with Retry (capped at two lines, with the whole title in its accessibility label), and the overflow sentences "A title can have up to 500 characters.", "Notes can have up to 2,000 characters." and "A list name can have up to 60 characters." Empty and failure copy uses the story wording exactly.

## Prototype behaviour

- Drafts are kept per destination in the model, through navigation, rotation, the 700 and 900pt changes and a failed save. A draft edited while its save is in flight is not cleared.
- Return adds and keeps the keyboard. Rotation restores focus to the same composer. Back or opening a todo ends entry, and returning does not raise the keyboard.
- Each Add or Return is counted. A second submit for the same destination while one is saving is suppressed.
- A submission resolves its list when it is made. If that list is deleted before the save finishes, nothing is written anywhere. From a smart list the text stays in that smart list's field and is not moved to another list. Deleting one of the person's own lists discards that list's draft with it.
- A failed save shows one banner above the todos, only in the destination where it was made. Retry clears it, which stands for a reload, and the text waits for an explicit Add (story 009). The banner also clears on moving to another destination, on deleting the list, and when a later save from the same destination succeeds. A failure that lands after the person has left is not shown elsewhere.
- Todo ids are reused to stress identity. Actions carry the id and an instance token, and completion also carries the state the row showed. Undo restores the payload and original place with a new token, so a delete, completion or rename captured before the delete does nothing. List ids and the colour turn are never reused, so an old Undo or confirmation cannot reach a later list.
- The destination line is capped at two lines and truncates in the middle. The field's accessibility label carries the full name.
- Details close when their todo leaves the open list, by completion, a day change or unflagging, and when an agent completes it (stories 003, 005, 010).
- Agent changes are a **Fixture**. A completion names the todo the agent read at launch, so a replacement with the same title is untouched. Additions append in creation order.

## Breakpoints to verify

| Viewport | Layout |
| --- | --- |
| iPhone portrait, 402pt | Stack |
| iPhone landscape, 874pt | Two columns with Lists |
| iPad mini portrait, 744pt | Two columns with Lists |
| iPad 11-inch portrait, 834pt | Two columns with Lists |
| iPad mini landscape, 1133pt, and 13-inch, 1032pt | Three columns |
| `-frame 360x420` | Stack inside a device, the minimum window |

## Host ownership

The host owns the window menu, the 44pt window button with its 8pt gap and the `--nc-frame-version: 1` framing. The prototype adds no commands and draws no window button. Installed framing awaits a check on a real host.

## Web mapping (to verify, not promised)

The pinned stack follows the [portfolio decision](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md), `framework7` and `framework7-svelte` 9.4.0 with `svelte` 5.59.2. The current mapping in [design 006](006-framework7-svelte.md) stays for panes, rows, the Todo pane, New List, the Due popup and Delete List. Only the rows below would change or need checking.

| Feature | Design 006 today | Proposed change and fallback |
| --- | --- | --- |
| Quick entry | `Input` and a send `Link` in the pane's bottom `Toolbar` | Keep the same controls. A product modifier class adds `backdrop-filter` to that toolbar. Check computed styles in WebKit and Chromium. The fallback is the current solid toolbar, also used under Reduce Transparency. |
| Destination line | None | Text in the same `Toolbar`, above the `Input`. Measure contrast over moving rows. |
| Undo Delete | An inline region over the composer with Undo Delete and Dismiss `Link`s (decision 005) | Unchanged in form. For the study it stays until dismissed or superseded, with ⌘Z bound on the page. |
| Retry banner | Banner above the todos | Keep it outside the scrolling `List`. |
| Due Day | `Popup` with Cancel and Save, tonal `Button`s, inline `Calendar` and Clear Date | Clear Date is staged and only Save commits it. |
| Delete List | `Dialog` with Cancel and Delete, focus on Cancel | One title naming the list and its todos, no message. |

Shared components are not patched here.

## Proposed acceptance criteria

These are proposals for review and are not approved criteria.

1. Wherever quick entry is offered (every list except Completed, and only when a list exists), it shows "New Todo in ‹list›" above the field, with "· Today" or "· Flagged" where decision 006 applies, while the field has text.
2. A todo submitted from a smart list whose resolved list is deleted before it saves is not created anywhere, and its text stays in that smart list's field.
3. Tapping Add three times while a save is in flight creates one todo.
4. After a failed add, Retry clears the banner and does not add. The text stays until Add is tapped.
5. Undo Delete is offered for at least 10 seconds, has Dismiss and responds to ⌘Z.
6. In the floating variant, the destination line and typed text keep at least 4.5:1 contrast over any row passing beneath.
7. With Reduce Transparency on, the panel is solid.
8. Every control in the panel, banner and Undo offer measures at least 44 × 44pt as rendered.

## Alternatives rejected

- Glass on rows, tiles, Undo or the banner. It nests material and decorates content.
- A toolbar add button with a sheet. It hides the destination and slows repeated entry (design 003).
- A destination picker in the panel. Moving todos between lists is out of scope.
- A prompt-only destination. It disappears while typing.
- The native alert message for the consequence. It measured about 3:1.
- A web `Toast` for Undo Delete. Design 006 already places an inline region over the composer.

## Automated tests

Unit tests in `BoardTests` check the model only. UI tests in `ScenarioUITests` drive the issue scenarios and `CaptureUITests` record states. Return entry, focus after Back, rotation mid typing and New List after rotation are phone-only and skip on iPad. Rotation tests depend on the simulator accepting the orientation change. Target checks wait up to 2 seconds for a frame to settle before asserting 44 × 44pt. Results belong in the [evidence report](009-liquid-glass-evidence.md), not here.

## Limitations

- No automated assertion covers Reduce Transparency, Increase Contrast or contrast over moving rows. Increase Contrast captures at maximum text size were taken separately and are reported with the evidence, not here.
- Accessibility labels and announcements are set in code. This page does not claim a VoiceOver review.
- The prototype runs no host. Retry does not reload real data and Try Again loads the sample board.
- Picking the already highlighted day in the month may not register after Clear Date. The shortcuts always do.
- Undo duration beyond the study, and Undo for completion or list deletion, remain open questions.
- The New List name survives rotation and its colour choice does not.

## Open decisions for the product owner

1. Floating or inline quick entry.
2. The destination line and the proposed wording.
3. Undo Delete duration after the study.
