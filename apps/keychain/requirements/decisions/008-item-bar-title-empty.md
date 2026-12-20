---
type: decision
decided_on: 2026-12-20
---

# The item page's bar has no title

The item page leaves its bar's title empty. The service is named once, in full, beside its tile at the head of the page;
the bar holds only the back button (iPhone), the expand button and Add Item (iPad).

## Rationale

Every house detail page leaves the bar's title empty so the back button can say where the person came from:
Patterns/Detail page, Patterns/Contacts app (the card), Patterns/Mail app (a message), Notes' note and the Assistants
card. The name in the bar repeated the name directly beneath it, and cost something: measured on the iPhone 16 Pro
(iOS 18.6, the `item-long` baseline before this change), the 54-character service filled the bar and the back button lost
its "All Items" label, leaving a bare chevron. With the title empty the same screen shows "All Items" beside the chevron
and the service wraps in full under it (`spec/iphone-16-pro/item-long.png`).

The delete confirmation still names the service in its title, since it stands apart from the page.

## Related

- Story: [Browse the items the node keeps](../stories/001-browse-items.md)
- Decision: [Keychain is designed after iOS 18 Passwords](001-nearest-ios-app-is-passwords.md)
- Design: [Keychain](../designs/001-keychain.md)
