---
type: design
status: "PROPOSED"
---

# Projects · A board beside a notebook

[Technical study for #4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-projects/-/issues/4) · [Evidence and replay](006-glass-evidence.md) · [Participant brief](005-glass-brief.md)

A person planning a release needs to know which project owns a task, where the task went and whether their writing is safe. Use **project → view → item** as the reading order. Reserve glass for controls that float above the work. A long issue title and a paragraph of notes need stable paper.

I started with the vault and [approved board](../approval/index.md), briefed one Claude Code Opus designer, independently inspected the first native pass and directed a revision. The pictures compare three distinct artifacts. Simulator interaction is evidence of behaviour. A design judgment is a hypothesis until people try it.

## Whole windows

| Approved 3 December | Current Framework7 on main | Proposed SwiftUI |
|---|---|---|
| <img src="../approval/iphone.png" width="230" alt="Approved phone with plus in top bar"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/b5e1cc0ac1afae15be40ca66664332e3/web402.png" width="230" alt="WebKit phone with lower plus"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/74006c8fd50568964a9dc694a693a9e0/phone-light.png" width="230" alt="iPhone 17 with named Add Issue"> |
| <img src="../approval/ipad.png" width="320" alt="Approved sidebar and three lanes"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/f9e35d884bc173a6eca1a59cb1a2f97f/web1032.png" width="320" alt="WebKit tablet at 1032"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/ab52ce6127aa58cd98ff08d7819251ab/large-light.png" width="320" alt="Native iPad Pro 13 board"> |

Keep the card as the visual authority, the stories as the functional contract and the [later shared frame](../index.md#shared-ios-controls) for controls. The card shows a toolbar plus and a wide Add Issue. It does **not** show lane pluses. The current phone already moves creation to the lower right. This study tests naming it. The current [desktop](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/18ccc752e0b6b69e24172821e41b4860/web1280.png) follows iPad, including its proportional project list, with no third pane.

## Decisions for review

| Need | Proposal | Other path and cost |
|---|---|---|
| 001, 004, 022 · regain orientation | Keep key and counts near the heading and selection in the list. Show the next lane on narrow boards and preserve three lanes on tablet. | Pinning all three lanes on a narrow phone leaves too little space to read or hit a card. |
| 002, 005, 010, 012 · add in context | Name the floating action Add Issue in Board and Issues, New Page in Pages. On tablets place it beside the heading. Reserve New Project for project navigation. | The toolbar plus costs less space but conceals scope. Lane buttons invite a task to start in Done, contrary to 005. Inline fields consume the first card's space. |
| 006, 007, 021 · move with confidence | Keep drag, disclose Move on the card, then name the key and destination with Undo. A newer revision wins and invalidates stale moves. | A hidden long press is hard to discover. Silent last writer wins hides an agent's intervention. Repeated Move controls cost attention. Measure first use and accidental openings. |
| 011, 013–015 · leave safely | Read on solid paper. Let writers explicitly park a draft in memory before switching. State the consequence of deleting a branch and keep a cancel route. | Discard alone forces a decision before switching. Silent autosave could publish unfinished text. Durable private drafts need a separate retention decision. |

## Proposed criteria only

1. The current project, view and intended creation target remain identifiable before acting. Selecting another project opens its Board. Only the board strip pans horizontally.
2. A user can move WEB-17 without dragging, verify it in Issues and undo its last unchanged move. A late result must never offer Undo under another project. A newer status must name the winning change.
3. A kept draft survives switching away and back **within the open study**. A refused save leaves the same text available for retry. A cancelled or superseded prompt cannot delete anything, even after reopening the same page.
4. Preserve 44 pt activated areas, strong contrast and reachable actions above the keyboard. Use one layer of system material per floating group. Where transparency is unavailable, retain solid controls with the same hierarchy.

## Framework7 handoff

Keep the [pinned stack and mappings](003-framework7-svelte.md). Use Framework7 and Framework7 Svelte 9.4.0 in iOS mode with Svelte 5.59.2. No shared code or token changes here.

- Use Page, PageContent and Navbar in each pane. In Apps share the first bar with the window menu and let the launcher own the top inset. Standalone owns safe areas. Preserve the phone root and drawer dismissal rules. Restore focus across pane changes.
- Keep Segmented with three Button tabs, arrow keys and one Tab stop. Map cards to ListItem and Chip. Attach a keyboard-accessible Popover menu to the card. Preserve drag and the status picker. Keep results in Toast with Undo and one persistent spoken status region.
- Review sizing with the shared CollectionToolbar owner before placing a label inside its square Link. Keep the tablet Button. Use a single Popup for the editor, ListInput fields and Dialog for deletion. Focus Cancel. Match the presentation token before resolving a close, use Escape and restore focus to the opener.
- UIKit scroll-edge refraction, system sheet transitions and SwiftUI glass have no exact browser equivalent. Inspect the actual painted Link and its ancestors in both engines. Use an opaque fallback and system reduced preferences. Avoid additional blur inside a filtered group. Check the installed host, on-screen keyboard and focus transfer again before a port under the [implementation standard](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47972369).

## Owner questions

Should we adopt the named action, explicit Move and session drafts? Which board breakpoint, sidebar width and high-contrast colours should ship? Should a stale move yield to the agent? Review the recorded limits and run the participant brief first. Keep decisions and the approved packet link in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580). No approval or implementation follows from this draft.

## Related

[Workspace](../stories/022-use-the-fleet-workspace.md) · [Collapse](../decisions/006-two-columns-that-collapse-to-a-stack.md) · [Move](../decisions/007-every-move-has-a-way-that-is-not-dragging.md) · [Agent writes](../decisions/008-an-agent-never-overwrites-what-is-being-edited.md) · [Delete](../decisions/009-deleting-says-what-goes-with-it.md) · [Content](../decisions/012-long-form-text-sits-on-white.md)
