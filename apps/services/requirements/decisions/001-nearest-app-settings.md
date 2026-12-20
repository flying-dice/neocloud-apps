---
type: decision
decided_on: 2026-12-20
---

# Services follows iOS 18 Settings, laid out as iPadOS Notes

Services is designed after iOS 18 Settings: a list of things, each opening a grouped page of the thing's state, blue action rows, a switch, a pop-up choice and read-only values. On iPad it is three columns as iPadOS Notes (style guide rule 19): Filters, the list, the open service.

## Rationale

The app's job is to read a service's state and settings and occasionally act on it, which is what a Settings page does. Contacts was the other candidate (a card with quick-action buttons, as Assistants has); its card is about a person and its quick actions (message, call) have no counterpart, so it lends only its blue action rows and its label-over-value fields. iOS 18 behaviour was proven on the iOS 18.6 simulator: Contacts' card has blue action rows in groups and label-over-value fields; Calendar's New Event uses pop-up menus (Repeat, Alert) and a greyed Add until it can be added. Decided by the design stage of the migration, under the brief's rule that iOS 18 settles open questions.

## Related

- Story: [Browse services](../stories/001-browse-services.md)
- Story: [Read a service](../stories/004-read-a-service.md)
- Design: [Services](../designs/001-services.md)
