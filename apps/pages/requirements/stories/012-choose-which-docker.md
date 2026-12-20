---
type: story
importance: "Should have"
---

# Choose which Docker

As a person using NeoCloud, I want to see and change which Docker serves my sites, so that I can use another machine's.

## Acceptance criteria

- The person can read which Docker the server runs on: this machine's, or another's address.
- They can give another machine's Docker address, like tcp://192.168.1.20:2375, and connect once it looks like one; until
  then they are told what is expected.
- Connecting rebuilds the server on that Docker; one step returns it to this machine's.
- The person is told that the server is one container, removed when no site is on and rebuilt whenever anything changes.

## Related

- Design: [Pages](../designs/001-pages.md)
- Decision: [The server is one container, rebuilt on every change](../decisions/002-one-server-rebuilt-on-every-change.md)
- Decision: [Folders are checked only on this machine's Docker](../decisions/004-folders-checked-only-on-this-machine.md)
