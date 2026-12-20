---
type: story
importance: "Could have"
---

# Copy a password

As a person filling in a login elsewhere, I want to copy a password or an account name, so that I do not retype it.

## Acceptance criteria

- The password can be copied only while it is shown; the account name can be copied at any time, without showing the
  password.
- After copying, the person can tell it worked, at the thing they copied, with nothing popping up over the screen.
- A copied password is marked as concealed, so clipboard histories skip it.
- Hiding the password, leaving the item or leaving the app takes the password off the clipboard, if it is still the
  thing copied.

## Related

- [Show a password](004-show-a-password.md)
- Decision: [Results show where they happen](../decisions/004-results-where-they-happen.md)
