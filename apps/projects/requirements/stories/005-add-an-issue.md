---
type: story
importance: "Must have"
---

# Add an issue

As a person who has just thought of a task, I want to add an issue by typing its title, so that I capture it without
filling in a form.

## Acceptance criteria

- An issue is added by typing only its title. It starts as a medium-priority task in To Do, with the project's next key
  (WEB-8 after WEB-7), and shows there at once.
- Several issues can be added one after another without stopping between them.
- A blank title adds nothing. A title stops at 200 characters, so nothing typed is ever refused.
- A key that was used is never used again, even after that issue is deleted.

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [Typing stops at a limit](../decisions/003-typing-stops-at-the-limit.md)
