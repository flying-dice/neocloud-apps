---
type: design
status: "PROPOSAL"
---

# Pages · a publisher’s directory

[Windows, comparison and replay](006-glass.md) · [SwiftUI study](../prototype/Glass/project.yml) · [Session brief](005-glass-brief.md)

This is a proposal for [#4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-pages/-/issues/4). The [approved images](../approval/index.md), current stories and [portfolio rulings](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) remain authoritative.

## Design judgement

A person who published a folder needs to know what the node is serving and where to open it. A remote operator can inspect the same directory without accidentally visiting a service on their own machine. An interrupted operator needs to know how old the information is before deciding what to change.

- Distinguish a healthy workspace, an available provider and a folder it actually serves.
- Let a person read a name, source folder and reported result in one scan.
- Give visiting and publishing separate actions.
- Keep typed input until the provider accepts it or the person explicitly discards it.
- Keep content solid and place only working controls in the foreground.

## Decisions to review

| Question | Proposal and rationale | Alternative and cost |
| --- | --- | --- |
| Where do I begin? | Keep Sites, Settings and Server Log above hosting on the phone root per [019](../stories/019-open-the-pages-workspace-on-neocloud.md). Keep a full-width stack in both orientations per [Phone navigation](../index.md#phone-navigation). | The card starts in Sites. The 874 × 402 browser fixture has two panes. A phone stack gives up simultaneous comparison to keep a single navigation path when rotating. |
| Which folders are live? | Show “2 sites • 1 serving”. Exclude missing folders per 010. Use text plus a status symbol. Keep stock unavailable, the Alpha list read-only apart from Add and Remove, and Settings explicit about capability gaps per [013](../decisions/013-neocloud-hosting-availability.md). | A disabled card switch still suggests that this provider can turn a site off. Defer switches, hostnames, editing, logs and Docker configuration. |
| Where should I search and add? | On the phone use one content-sized glass capsule with flat controls. Expand Search on demand. The current browser already floats both controls. Keep search visible inside the tablet list per 014 and the portfolio ruling. Try a lower-right Add in the list pane. | A permanently expanded field uses more room but may be easier to discover. Header Add follows the card and stays clear of the keyboard. Compare both in sessions. |
| Where can I open it? | Separate Address, Folder and Publication sections. Serve the local preview only for a current, served site. Explain node loopback on remote devices. Use explicit Copy and Open on the node per 003 and 013. | Making the entire row a link would bypass inspection and suggest that every address works here. |
| What happens after a refusal? | Keep all fields, mark the field with a glyph and put the provider reason under the form per 004, 011 and 019. Use alerts for removal and discard so safe choices are visible. | A toast disappears while the person corrects input. The first confirmation popover hid Cancel. The discard alert differs from the sheet and popover in 008. |
| What if the node changes? | Keep last known sites, mark the reading old and block changes until a successful refresh. Offer Try Again per 015 and 019. Simulate external change explicitly. | A quiet retry alone leaves the operator guessing. Production still needs on-focus refresh, change signalling and the existing workspace protections. |

Tablet dividers follow the card at 210 and 530 of 1032. From 700 through 899 use a 320 pt list and a 280 pt sidebar overlay. Below 700 use a stack. Independent native stacks keep search inside its pane. An initial split view extended search across the inspector. Keep shared blue controls and review low-contrast text separately before any token change.

## Proposed acceptance wording · awaiting decision

1. The phone opens at Pages with no Back action. Selecting Sites again opens the list. An unavailable node offers no publication controls.
2. A current list distinguishes total sites and served sites. A missing folder has a reason. A remote or stale reading cannot open the viewer’s loopback address.
3. On a supported provider the tablet search stays visible. Search filters by name, folder or address. A filtered-out selection clears. A new publication clears search and opens its detail.
4. Add stays disabled while a required field is blank. Refusal keeps all values and focuses the field. Repeated submissions produce one site. Keep Editing preserves all changes.
5. During failed refresh, the list remains readable and changes are blocked. Retry keeps the latest valid selection. A deleted selection closes.
6. Remove names the site and source folder, explains that files remain and offers Cancel. Changing sites or leaving the app disarms a pending confirmation. A confirmed removal targets only the named site.
7. Each control has a 44 × 44 pt target. Test with keyboard, maximum text, assistive technologies and 360 × 420. Verify one layer of material over solid content and a fallback when transparency is reduced.

## Framework7 transfer after approval

Keep the [pinned stack](003-framework7-svelte.md) with Framework7 and framework7-svelte 9.4.0, Svelte 5.59.2, Vite 8.4.0, plugin 7.3.2 and local Icons 5.0.5. Use the iOS theme. No shared edits or parity claim.

| Native study | Port candidate | Verification |
| --- | --- | --- |
| Stacks and sidebar | Shared frame, Page, PageContent, Navbar, List and ListItem | Reserve the launcher’s first toolbar menu slot, avoid a second status inset and retain device safe areas on direct visits. Restore focus after a breakpoint change. |
| Floating actions | Shared collection controls, Link, Searchbar and one parent surface | Native refraction stays native. Inspect computed backgrounds and filters including pseudo-elements in both engines. Use flat child controls and request an opaque system fill if backdrop support or legibility fails. |
| Notices and empty states | Inset Block with Icon and Button, Preloader, shared EmptyState | Reserve the empty action for recovery. Keep Add outside it. Announce stale and recovered states. |
| Add Site | Popup, Navbar, ListInput and BlockFooter | Associate field errors, restore focus, keep the background inert and test the visual viewport with a live keyboard. |
| Detail and confirmation | BlockTitle, List, ListButton, external Link and Dialog | Bind confirmation to site ID. Escape chooses safety. Revalidate on return. Only an eligible address becomes an HTTP link. The preview sheet is study-only. |

The simulator uses in-memory fixtures and a single scene. The test tube simulates provider changes. No requests, Docker operations or file access are needed. Five representative sessions and owner decisions remain open. Record the approved portfolio packet in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580) before planning any implementation.
