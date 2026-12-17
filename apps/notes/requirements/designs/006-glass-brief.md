---
type: design-brief
status: "PROPOSAL"
---

# Notes Liquid Glass UX brief

A short brief for task-based sessions and review of the [Liquid Glass proposal](005-glass.md). It records no results. Results belong in the design MR, separate from automated checks.

## Goal

Learn whether people can capture a note at once, keep confidence that it is saved, and recover from failure and deletion without help.

## Setup

Run NotesStudy from [prototype/Glass](../prototype/Glass) on iPhone and iPad with iOS 27. Start with no argument unless a task names one. Use only the local sample notes. Simulation items are in the More menu or the Simulate menu and are operated by the facilitator.

## Tasks and observable success

| # | Prompt | Success | Trace |
| --- | --- | --- | --- |
| 1 | Search for "market", then write a new note about bread | The new note opens with the caret ready and search clears | Story 002, Story 003 |
| 2 | Type two lines with the keyboard up, rotate, then rotate back | Text, caret and selection are where they were | Story 002 |
| 3 | Switch to the Home folder and return to the note | The note and its text are intact | Story 001 |
| 4 | Pin the note, then move it to Work | Pinned heading shows it and "Moved to Work" is shown and heard | Story 004, Story 006 |
| 5 | Delete the note, then bring it back | Undo or Recover returns it, pinned as before after Undo | Story 007 |
| 6 | Facilitator turns on Fail Next Save. Keep typing, then try to leave | The message stays beside the text, leaving is refused, Try Saving Again clears it | Story 009 |
| 7 | Facilitator runs Agent Adds to Open Note while text is unsaved | The typed text is kept, the held message appears, and Keep Agent Text as a Separate Note creates a note | Story 009, Story 010 |
| 8 | Try to remove a sample forever. Cancel first, then confirm | Cancel changes nothing, confirm removes only that note | Story 008 |
| 9 | Add a folder named "work" | The duplicate is refused with one sentence | Story 005 |
| 10 | With a keyboard, press Shift-Command-F from an open note | Search is focused | Accessibility |

## Checks for the reviewer

- 360 by 420 with `-mini360`, phone landscape, iPad 700 and 900 widths, `-folders` phone root.
- AX5 with `-ax`, Increase Contrast with `-contrast`, Reduce Transparency, Reduce Motion and VoiceOver.
- Slow retry with `-failed -slow`.
- 44 point targets and contrast of text over glass on changing content.
- Rapid repeated taps on Try Saving Again and on Delete.
- Light and dark, standalone and `-installed`.

## Recording

Record device, build, argument, steps, pass or fail and untested cases for each task. Recruit at least five representative users across phone, tablet, keyboard and assistive technology use. Record unaided completion, wrong turns, time to first character, perceived save state and any loss of text or selection by anonymous participant code. Keep these observations separate from automation. No sessions have run.
