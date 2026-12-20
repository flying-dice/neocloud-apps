---
type: decision
decided_on: 2026-12-20
---

# The app is laid out as Settings, with the names as Notes' list and item

The DNS page is a page of iOS 18 Settings: the server's switch with its state in words, a warning when it can't
answer, the places (Names, Log), then the settings, each opening a page of its own. It is the app's places. The names
are a list and an item: on iPhone the app opens on Names with the DNS page one step back; on iPad the DNS page, Names
and the open name are three columns, as iPadOS Notes, with the DNS page hidden at rest, and the log and the settings
open beside the DNS page, as Settings (decision 005).

## Rationale

The nearest iOS 18 app is Settings: a service with a switch, a status and settings with values (Settings' own pages,
measured on the 18.6 simulator, and the docs' Settings app pattern). The names are what the person moves through
most, and the house lays out places, a list and items as Notes does (style guide rules 19 and 20), as Chats and
Assistants open on their lists with their places one step back. The cost: the server's state is one step away on
both devices, not on the first page (story 001 allows one step), so when the server is wanted on but not answering,
Names says so at the top of its list and opens the DNS page from there (proposed in decision 006). Decided by the
migration agent; the product owner may prefer the DNS page first on iPhone (open question in the index).

## Related

- Story: [See whether the server is answering](../stories/001-see-whether-the-server-is-answering.md)
- Story: [Browse names](../stories/003-browse-names.md)
- Story: [Recover when the server is not answering](../stories/006-recover-when-the-server-is-not-answering.md)
- Decision: [On iPad, Names is laid out as Notes and the other pages as Settings](005-ipad-names-as-notes-pages-as-settings.md)
- Decision: [Proposals for showing the server's state, awaiting the product owner](006-proposals-for-the-server-state-awaiting-the-product-owner.md)
- Design: [DNS](../designs/001-dns.md)
