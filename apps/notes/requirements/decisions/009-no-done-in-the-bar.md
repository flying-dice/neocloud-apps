---
type: decision
decided_on: 2026-12-20
---

# No Done in the bar: the keyboard goes away by the system's own means

The note's bar is the same typing or not: ⋯, then compose, the outermost at the trailing edge (style guide rules 4 and 20). The keyboard goes away the way the system gives:

- **iPhone (prototype):** a drag down the text, the keyboard following the finger.
- **iPad:** the keyboard's own hide key.
- **iPhone (web):** Safari puts its own Done in the bar above the keyboard for a text area. The page adds nothing.
- **Hardware keyboard:** there is no on-screen keyboard to put away.

This replaces the first design, which put Done in the outermost place while typing and moved compose and ⋯ one place left.

## Rationale

- **Compose stays where the finger expects it.** With Done outermost, compose was no longer top right, and it moved the moment the keyboard came up. A second tap on the same spot then hit Done instead of starting a note.
- **No reference app adds Done.** Chats, Assistants and the shell's Notes blueprint (`apps/notes-svelte`) put no Done in the bar. The first design's evidence was Reminders' and Contacts' editors, but those have no compose in their bar, so they don't settle where Done goes beside one.
- **The system already does it.** Measured on the iOS 18.6 simulators, with this prototype, 2026-12-20, by a UI test that drove a drag and a key:
  - **iPhone 16 Pro:** a drag down the text put the keyboard away, on a new empty note (`-compose`) and on a short note (`-note 3`). The keyboard count went from 1 to 0. The bar read All Notes, More, New Note before and after.
  - **iPad (7th generation):** the keyboard showed a "Hide keyboard" key, and tapping it put the keyboard away. The count went from 1 to 0, on both notes.
  - **Safari on the iPhone:** a `textarea` brought up Previous, Next and Done above the keyboard, and Done put the keyboard away.
- **Story 002 holds without it.** Its rule is that the person can put the keyboard away without leaving the note.

## The alternative, put to the product owner as a proposed pattern

A Done button in the bar while typing would be a house-level pattern, and the design guide says to propose one, not add it: "seek, don't add". The option, for the product owner to accept or refuse before any app uses it:

- **Done while typing, to the left of compose.** Compose stays outermost and never moves. Done sits beside it, and ⋯ moves one place left while the keyboard is up.

The web build doesn't need it: Safari's own Done covers the iPhone, and the hide key covers the iPad. One case is unproven: an installed web app on iPhone might not show Safari's bar above the keyboard. That is Judgement, to check in the build stage. If it fails there, the web build needs a way of its own, and this proposal comes back.

## Related

- Story: [Write a note](../stories/002-write-a-note.md)
- Design: [Notes](../designs/001-notes.md)
- Decision: [Three columns on iPad, opening with no note](008-ipad-three-columns.md)
