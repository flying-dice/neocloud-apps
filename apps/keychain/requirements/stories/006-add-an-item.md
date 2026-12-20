---
type: story
importance: "Must have"
---

# Add an item

As a person using NeoCloud, I want to keep a new password for a service and account, so that this node remembers it
for me.

## Acceptance criteria

- The person gives a service, an account and a password; the password is not readable while it is typed.
- The item can't be added until the service and account both have something besides spaces; the password may be left
  empty ([Add an item the keychain has](007-adopt-an-existing-item.md)).
- A service and an account of up to 200 characters, and a password of up to 4,000, are kept; one more is refused with
  one sentence naming the field and the limit ("Use 200 characters or fewer for the service."). A character is what the
  person sees (an emoji is one); service and account are counted without the spaces at their ends, the password as
  typed.
- An item whose service and account match one already listed is refused: "This item is here already."
- A password the keychain already holds for that service and account is never replaced; the person is told so, and
  what they typed stays.
- A new item is opened once it is kept, with its password hidden; an account or text filter that would hide it is
  cleared.
- After a refusal nothing the person typed is lost, and the sentence goes as soon as they change what they typed.

## Related

- [Add an item the keychain has](007-adopt-an-existing-item.md)
- [Keep or discard an unsaved item](008-keep-or-discard-an-unsaved-item.md)
- [Know when the keychain is waiting](013-know-when-the-keychain-is-waiting.md)
