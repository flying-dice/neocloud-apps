---
type: decision
decided_on: 2026-12-20
---

# Proposals for showing the server's state, awaiting the product owner

Three ways of showing the server's state have no pattern in the developer docs (`packages/docs`) or the style guide.
Under the design guide's "seek, don't add", they are proposed here and wait for the product owner's decision. The
prototype is built only from what the shell already has (`nc-row` with a tile, a subtitle, a value, a switch, or as an
action row, and section footers), so nothing in it adds to the guidance. Proposal 1 is shown in the prototype as the
proposed answer, and the web build must not start on Names until it is decided.

## 1. The server's problem at the top of Names (story 006)

**Need.** The app opens on Names on both devices, and the DNS page, where the warning is, is one step back (hidden at
rest on iPad). Without a sign on Names, a person learns the server stopped answering only by going back, which is what
story 006 is written to prevent.

**Proposed.** While the server is wanted on but not answering, or Docker can't be reached, Names' list starts with one
row that says so in the DNS page's own words: an orange tile with the warning symbol, the title ("The Server Isn't
Running"), the reason as its subtitle, and a chevron. It opens the DNS page (iPhone: back to it; iPad: the places column
comes out). It goes when the server answers again, and isn't shown while the server is off, changing, or can't run on
this host. On iPad it is hidden while the places column, which says the same, is out. Built from `nc-row symbol tile
subtitle accessory="chevron"` as the list's first row (`data-testid="server-problem"`).

**Why this one.** It is where the person is, it stays until the problem goes (no passing message, rule 18), and it
uses a row the shell has. iOS 18 Settings puts what needs attention at the top of its list (measured on the iOS 18.6
iPad simulator: the Apple Account row with "Sign in to access your iCloud data…" heads the list).

**Alternatives.** (a) The count at the list's foot says it in red when the server isn't answering ("Server Not Running ·
7 Names"), tappable: quieter, but out of sight below the fold with many names. (b) Nothing on Names (the earlier
design): story 006 isn't met.

**Where it would be written.** Style guide, Feedback (beside rule 18): "A standing problem shows as the first row of the
list the person is on, in the words of the page that explains it, and opens that page." Example: a story in
`packages/docs/src/patterns/Lists.stories.js`.

## 2. A status dot before a row's subtitle

**Need.** A row whose subtitle is a state (DNS's server; Containers', Services' and Processes' rows will be the same)
reads faster with a coloured dot: green answering, grey off, orange changing, red failing. The words alone say it
(story 001), so the dot is optional.

**Proposed, not built.** An `nc-row` attribute, `status="positive | neutral | changing | failing"`, drawing an 8-point dot
in the system's green, grey, orange or red before the subtitle, hidden from assistive technology. The prototype shows
the words only, which the shell already does.

**Where it would be written.** `nc-row` in `packages/shell/src/list.ts`; style guide rule 11 (rows say what's inside
them); an example in `packages/docs/src/patterns/SettingsApp.stories.js`.

## 3. A problem group on a Settings page

**Need.** A page of settings that has to say "this failed, here is why, try again" (DNS's server; Containers and
Services will need the same).

**Built from what exists.** A section with one `nc-row` (an orange tile with `exclamationmark.triangle.fill`, the title,
the reason as its subtitle), then an `nc-row action` (Retry, or Choose Docker), and a section footer for anything more
(that names and settings are kept). The earlier design's semibold title and bare orange symbol were the app's own and
are gone.

**Proposed.** Document it as the house's way of showing a failure on a settings page: a story "Problem" in
`packages/docs/src/patterns/SettingsApp.stories.js`, and a line in the style guide's Feedback section. No new element.

## Rationale

The design guide says to stop, propose and wait when a screen needs something the guidance doesn't cover, and to build
with what it already allows meanwhile. The migration runs unattended, so the proposals are recorded here and in the
index's open questions for the product owner's review packet. Recorded by the migration agent after the senior UX
designer's review.

## Related

- Story: [See whether the server is answering](../stories/001-see-whether-the-server-is-answering.md)
- Story: [Recover when the server is not answering](../stories/006-recover-when-the-server-is-not-answering.md)
- Story: [Choose which Docker runs the server](../stories/010-choose-which-docker-runs-the-server.md)
- Decision: [The app is laid out as Settings, with the names as Notes' list and item](002-laid-out-as-settings-with-names-as-notes.md)
- Design: [DNS](../designs/001-dns.md)
