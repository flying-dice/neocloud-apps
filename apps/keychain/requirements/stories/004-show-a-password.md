---
type: story
importance: "Must have"
---

# Show a password

As a person using NeoCloud, I want to see an item's password only when I ask for it, so that it is never on screen
otherwise.

## Acceptance criteria

- Opening an item shows its service and account, and that it has a password, without reading the password.
- Asking to see the password reads it from the keychain then, and not before.
- While the keychain answers, the person can tell it is waiting and may ask them to allow it
  ([Know when the keychain is waiting](013-know-when-the-keychain-is-waiting.md)).
- The password is shown in full in a fixed-width face, so `l`, `1` and `I` can be told apart; a long password wraps
  rather than running off, and the person can select it.
- Hiding it, opening another item, going back, finding text that hides the open item, and leaving the app each forget
  the password at once; it has to be asked for again.
- An answer that arrives after any of those shows nothing. Asking twice shows only the second answer.
- When the keychain refuses, the person reads one sentence next to the password saying why and what to do: the keychain
  is locked or said no ("Unlock it, then try again."), the password is no longer there ("Delete the item, then add it
  again if you still need it."), or it isn't text and can't be shown.

## Related

- [Copy a password](005-copy-a-password.md)
- [Know when the keychain is waiting](013-know-when-the-keychain-is-waiting.md)
- Decision: [A password is shown only on request, where it lives](../decisions/003-show-in-place-on-request.md)
