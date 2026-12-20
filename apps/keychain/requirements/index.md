---
type: requirements-index
status: "DRAFT"
---

# Keychain product requirements

Keychain is where a NeoCloud node keeps passwords: for the person, and for the agents and apps they run on it. The person
browses what is kept by service and account, shows a password only when they ask for it, copies it, adds an item
(or lists one the node's keychain already holds) and deletes one. Agents can list what is kept and add to it; Agents and
Chats can take a password they need. Keychain is the only app on a node that can reach its credential store.

## Objective

A person can keep a password on their node once, find it in seconds, and see it only when they mean to, and the apps they
allow can use it without it being typed into each of them.

## Stories

- [Browse the items the node keeps](stories/001-browse-items.md)
- [Browse by account](stories/002-browse-by-account.md)
- [Find an item](stories/003-find-an-item.md)
- [Show a password](stories/004-show-a-password.md)
- [Copy a password](stories/005-copy-a-password.md)
- [Add an item](stories/006-add-an-item.md)
- [Add an item the keychain has](stories/007-adopt-an-existing-item.md)
- [Keep or discard an unsaved item](stories/008-keep-or-discard-an-unsaved-item.md)
- [Delete an item](stories/009-delete-an-item.md)
- [Recover from a failure](stories/010-recover-from-a-failure.md)
- [List items as an agent](stories/011-list-items-as-an-agent.md)
- [Add an item as an agent](stories/012-add-an-item-as-an-agent.md)
- [Know when the keychain is waiting](stories/013-know-when-the-keychain-is-waiting.md)
- [Know whether this node can keep passwords](stories/014-check-keychain-availability.md)
- [Give another app a password it needs](stories/015-give-another-app-a-password.md)

## Designs

- [Keychain](designs/001-keychain.md)

## Decisions

- [Keychain is designed after iOS 18 Passwords](decisions/001-nearest-ios-app-is-passwords.md)
- [Accounts are the places](decisions/002-accounts-are-the-places.md)
- [A password is shown only on request, where it lives](decisions/003-show-in-place-on-request.md)
- [Results show where they happen](decisions/004-results-where-they-happen.md)
- [Delete asks first, as iOS 18 Passwords](decisions/005-delete-asks-first.md)
- [Leaving a new item with something typed asks first, as Contacts](decisions/006-discard-asks-as-contacts.md)
- [Items are not edited](decisions/007-items-are-not-edited.md)
- [The item page's bar has no title](decisions/008-item-bar-title-empty.md)
- [A narrow item panel says what is open, in brief](decisions/009-a-narrow-item-panel-says-what-is-open.md)

## Non-functional requirements

- **Secrecy.** No password is read from the keychain, drawn on screen, put in the page's address, logged or kept in the
  browser except while the person has asked to see it; leaving the item or the app forgets it.
- **Responsiveness.** Every action answers within a tenth of a second, if only to show the keychain is working on it.
- **Sizes.** Works from a 320-point-wide window to a full iPad in landscape, with nothing cut off without a sign and no
  sideways scrolling: one column on iPhone, the list and the item side by side on iPad, the accounts beside them on
  request.
- **Light and dark.** Follows the system's appearance, live.
- **Input.** Everything can be done by touch and by keyboard alone; every control has a name a screen reader reads.
- **Contrast.** Text 4.5:1 against its ground, large text and symbols 3:1, in light and dark.

## Assumptions

- The node's credential store is the one the `keyring` module reaches; it may ask the person to allow a read or a write,
  and may be locked.
- A service and an account identify an item; the keychain holds at most one password for them.

## Out of scope

- Editing an item or changing its password (delete and add again; [decision](decisions/007-items-are-not-edited.md)).
- Passkeys, verification codes, Wi-Fi passwords, shared groups, security warnings and Recently Deleted (Passwords has
  them; this node's keychain holds only passwords).
- Generating passwords, and filling them in to other apps' forms.

## Open questions

- **Change Password.** Should the person be able to replace a password from here (Passwords' Change Password…), given that
  other apps may depend on it? Today: no ([decision](decisions/007-items-are-not-edited.md)).
- **The places in iPad portrait.** With the accounts shown beside the list, an 810-point portrait window leaves the item
  panel about 115 points with nothing open and 73 with an item open (measured on the iPad 7th generation). There the
  panel says what is open in brief, and the expand button gives the item the window
  ([decision](decisions/009-a-narrow-item-panel-says-what-is-open.md)). Chats has the same three columns. iOS 18 Contacts
  in portrait never shows them side by side: its list lies over the dimmed card, with Lists behind its back button
  (measured on the 18.6 simulator). Should the house's places and list lie over the item in portrait too (STYLE-GUIDE
  rule 19)?
- **Which apps may take a password.** Agents and Chats today ([story 015](stories/015-give-another-app-a-password.md));
  whether the person should see or choose that list in Keychain.

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- The house style: `packages/shell/STYLE-GUIDE.md`
