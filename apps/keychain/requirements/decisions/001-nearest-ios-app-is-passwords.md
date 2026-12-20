---
type: decision
decided_on: 2026-12-20
---

# Keychain is designed after iOS 18 Passwords

Keychain follows iOS 18 Passwords, the iOS 18 app nearest to it: places (Passwords' categories; here the accounts), a
list of items each with a lettered tile, an item's page on the grey ground, and New Password's sheet. Where Passwords and
the house style differ, the house style wins: one solid bar with small titles, Add Item top right rather than in a bottom
toolbar, the places as white rows in grey groups rather than a grid of tiles.

## Rationale

Passwords is Apple's own app for the same job (keeping service and account credentials and showing a password on
request), and it is installed on the iOS 18.6 simulator. Measured there (2026-12-20, iPhone 16 Pro, by an XCUITest that
read each screen's accessibility tree):

| Passwords on iOS 18.6 | Keychain |
| --- | --- |
| Opens on its places; All lists every password; back returns to the places | Opens on All Items; Keychain (the accounts) is one step back |
| Item page: grouped rows on grey; a 56 pt grey rounded tile with the first letter, the title beside it | The same tile and title; the bar's title left empty, as every house detail page ([decision 008](008-item-bar-title-empty.md)) |
| Rows put label and value side by side | Label over value, as Contacts' card, because an account may be 200 characters and a password 4,000 |
| Password: tapping its row offers Copy Password in a callout | A Show/Hide button in the row, and Copy rows beneath (no hidden gesture; the web has no callout) |
| Delete: in Edit, a red Delete row; an action sheet with a message and "Delete Password" | A red Delete Item row (there is nothing else to edit); an action sheet naming the item, with "Delete Item" |
| New Password: Cancel and Save in the bar, Save unavailable until it can be used, first field focused with the keyboard up | The same, as New Item |
| Cancel with text typed closes at once | Asks first, as Contacts does (decision 006) |
| Empty: "No Saved Passwords", a picture and a line, no button | "No Items", the same shape |
| + at the bottom right, in a toolbar | + top right in the bar (STYLE-GUIDE rule 4) |

Contacts (the other iOS 18 app the prototype borrows from) was measured the same way: its card puts each label over its
value, Delete Contact asks in an action sheet, and New Contact's Cancel with text typed asks "Are you sure you want to
discard this new contact?" with Discard Changes and Keep Editing.

## Related

- Story: [Browse the items the node keeps](../stories/001-browse-items.md)
- Story: [Show a password](../stories/004-show-a-password.md)
- Story: [Add an item](../stories/006-add-an-item.md)
- Design: [Keychain](../designs/001-keychain.md)
