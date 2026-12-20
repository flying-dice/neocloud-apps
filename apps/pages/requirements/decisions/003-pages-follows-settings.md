---
type: decision
decided_on: 2026-12-20
---

# Pages follows iOS 18 Settings

Pages is designed after iOS 18 Settings: sites are listed as Settings lists Wi-Fi networks (the state of the whole
first, then a row per site), a site's page is a Settings page (its switch first, values, blue actions, the red action
last), and the server's settings are a page of fields, choices and actions. Around it is the house shell: places, the
list and the open site in three columns on iPad, as Assistants and Chats.

## Rationale

What a person does in Pages is configure things that are on or off and read their state, which is what Settings is
for; the nearest single screen in iOS 18 is Wi-Fi with its networks and a network's details. Contacts (Assistants) and
Messages (Chats) were weighed and fit less: a site isn't a person or a conversation. Settings' rows are what the shell
already draws (`nc-row` with a tile, a switch, a value, `action` and `destructive`), so nothing new is needed.
Questions Settings doesn't answer (asking before discarding a form or removing) follow iOS 18 Contacts, checked on the
iOS 18.6 simulator (see the design page).

## Related

- Story: [Browse sites](../stories/002-browse-sites.md)
- Design: [Pages](../designs/001-pages.md)
