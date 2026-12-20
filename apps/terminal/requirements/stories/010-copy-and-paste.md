---
type: story
importance: "Should have"
---

# Copy and paste

As a person moving text in and out of the terminal, I want to copy output and paste text, so that I can reuse what I see.

## Acceptance criteria

- The person can select any output, including output scrolled back to, and copy it. What is copied is the text as shown, with no padding spaces at line ends.
- Copying is not offered when nothing is selected.
- Pasting types the clipboard into the shell while it runs, and is not offered when no shell is running.
- Pasting one line types it without asking (story 017 covers several lines).
- With a hardware keyboard, Command-C copies and Command-V pastes.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Confirm a multi-line paste](017-confirm-a-multi-line-paste.md)
- Decision: [No passing messages](../decisions/005-no-passing-messages.md)
