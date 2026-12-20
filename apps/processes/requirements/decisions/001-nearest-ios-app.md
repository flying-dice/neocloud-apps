---
type: decision
decided_on: 2026-12-20
---

# Processes is designed after iOS 18 Contacts and Reminders, laid out as iPadOS Notes

The programs are a searchable list that opens a card of facts, as Contacts lists people and opens a contact's card. The
order and refresh choices are submenus of the ⋯ menu, each showing its current choice, as Reminders' Sort By
([decision 009](009-view-choices-are-submenus.md)). On iPad the places, the list and the open
program are three columns, as iPadOS Notes (house rule 19).

## Rationale

Processes has a list of things and a page for each, with one destructive action at the end of that page: that is
Contacts. Its view choices (an order and a refresh rate, each one of a few, the current one checked) are what
Reminders' Sort By submenu holds; Files' inline groups were tried first and replaced. Both were proven on the iOS 18.6 simulator (iPhone 16 Pro) on 2026-12-20:

- **Files** (On My iPhone, ⋯): Select, New Folder, Scan Documents and Connect to Server; then Icons and List; then Name,
  Kind, Date, Size and Tags; then View Options. Each group is inline, the current choice checked; nothing is a submenu.
  The first design followed it; [decision 009](009-view-choices-are-submenus.md) replaced it.
- **Reminders** (a list, ⋯): Sort By is a submenu with its current choice (Manual) as a subtitle, opening in place to
  the choices with the current one checked.
- **Contacts** (Kate Bell's card): the name, then the facts in grouped rows (phone, email, address, birthday, notes), then
  the actions as tinted rows in their own groups, last. In Edit, Delete Contact is red and last, and asks again in an
  action sheet with Delete Contact in red over Cancel.

iPhone Storage (Settings › General), the closer match for a list of things by size with a removal action, is not on
the simulator (General has no iPhone Storage there), so it could not be checked and was not followed.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [The endings come last](007-endings-come-last.md)
- Story: [See what is running](../stories/001-see-whats-running.md)
- Story: [Inspect a process](../stories/005-inspect-a-process.md)
- Story: [Use any size of window](../stories/014-use-a-narrow-window.md)
