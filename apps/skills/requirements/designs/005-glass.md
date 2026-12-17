# Skills • What will the next agent read?

**Draft for [#4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/-/issues/4).** [Run it and inspect the evidence](007-study.md) · [Usability brief](006-brief.md) · [Requirements](../index.md)

Choose the right bundle, inspect its actual file, then make a deliberate change. A person comparing two release skills needs enough room to distinguish their descriptions. A writer checking a long line needs to see what was saved and what still exists only in the editor. The agent has read-only access and retains what it was given. The window cannot tell whether an agent has already fetched a particular revision.

## Compare the whole window

Each cell opens the complete capture. The [approved card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-03-migration-review/07-skills.png) and [portfolio rulings](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) remain authoritative. The middle column shows WebKit on main with the card fixture. Tablet search is expanded for inspection. The right column introduces two extra records, including a similar name. Compare reach and hierarchy across different viewports. The differences in size preclude direct pixel comparison.

| Approved | WebKit · 536d237 | Native study |
| --- | --- | --- |
| ![Approved phone](../approval/iphone.png) | ![Phone web reader](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/9f8aee20320123e3a4232da02f675f7a/web-phone.png) | ![Phone proposal](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/66466c3e684f801c70076ace90f20a5f/reader-light.png) |
| ![Approved tablet](../approval/ipad.png) | ![Tablet web reader](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/b52b76538e2adbce8a0350608ee9fab6/web-pad.png) | ![Tablet proposal](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/47dd33ed2ec16a19869f2ebe0d51ecae/wide-light.png) |

[Current phone collection](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/4f12011b2a8cb6c8fe3dd1e5514d5220/web-list.png) · [Desktop at 1280](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/81bbfc849ad8bfb2a20c70db4d116299/web-desktop.png)

**Measured baseline.** The card uses a purple accent, 38 pt list tiles, a 48 pt hero and Properties and Files before the document. On the phone it shows Edit. Today the shared frame uses blue actions, Edit and More in one group, and a bottom search field beside Add Skill in the collection. On tablet, search and Add Skill share the list header. The row symbol occupies 24×38. The web reader still groups actions in More. Library tags already follow name order. Preserve these portfolio exceptions to the card for stories 003, 007, 011, 012 and 013. The historical captures in approval/actual and the colour description in design 004 predate this measurement.

## Proposed criteria for review

The following wording and trade-offs are **judgement**. The native split and system search were tried and replaced after simulator failures. Floating islands and global search were evaluated on paper. Nothing changes an approved criterion.

| Principle | Observable proposal | Alternative and reason |
| --- | --- | --- |
| Compare before opening (001, 003, 012, decision 005) | Keep Library → list → reader. Filter within release by “publish”, match description, clear to see both. Changing tag closes an excluded reader. Retain the 700 and 900 boundaries, with a dismissible Library at two panes. | A flat global search hides the active group. Automatic system splitting obscured the reader on mini and dropped Library on the 13-inch device. |
| Keep the file in view (002, 011, decisions 004, 009–011) | Show the skill and selected file, keep file context during scroll, show only Source for plain text. Number logical lines once. Use a solid reading surface, with solid inset groups for metadata and files. | A skill-only title gives no file context once the header scrolls away. Glass behind code makes legibility depend on the previous line. |
| Put actions where their scope begins (004, 005, 007, 013) | Add Skill stays in the collection. Add File belongs to the selected skill. Use one contextual reader bar with Edit and More, Copy directly when wide and inside More when compact. Copy the exact selected text. | Three floating islands for Edit, Copy and Files can mask short lines or present a file action beside collection actions. A single bar leaves the supporting files in reading order. |
| Protect the writer (006, 008, 011, decisions 002, 003, 006) | Identify both bundle and file before abandoning edits. After refusal, rotation or Keep Editing, preserve every character. Retry must target the same identity and revision. Delete File names the path and surviving skill. Delete Skill names the bundle and earlier copies. | Implicit save or a generic Delete risks overwriting the wrong file or removing a whole bundle. Tracking an agent's last revision would imply unavailable knowledge. |
| Make control boundaries testable (accessibility and responsive NFRs) | Target at least 44×44 pt, 4.5:1 for small text and 3:1 for large text and meaningful icons. Test selected counts, prompt and metadata, 360×420, maximum type, keyboard dismissal, scroll edges and reduced effects. | A 44 pt layout frame alone says nothing about where taps land. Never add a simulated blur to a system control. |

## Handoff for a later Framework7 port

[Framework7 standard](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47972369) and [existing map](004-framework7-skills.md). Treat these as candidates for verification against the pinned packages, Framework7 and framework7-svelte 9.4.0, Svelte 5.59.2 and framework7-icons 5.0.5. No web changes proposed for this branch.

| Need | Start with | Verify before adoption |
| --- | --- | --- |
| Columns and compact navigation | View, Page, Navbar with large titles on root collections, PageContent and Menu / Media List with ListItem links | Preserve list scroll and selected identities across back, reselect and resize. Retest the Panel breakpoint issue recorded in design 004 before changing the current overlay. Make obscured content inert and restore focus. |
| Search and create | Inline Searchbar with custom filtering and Toolbar in the shared phone frame. List navbar on larger screens | Filter within the tag. Clear with a labelled control. Retain caret and intentional dismissal. Verify 44 CSS px hit targets and visible focus under zoom, keyboard and safe insets. |
| Reading | Strong inset List, Chips, Segmented with Buttons, existing Markdown rendering and literal source | Keep Properties, Files and document surfaces solid. Wrap source with one number per logical line. Bound code and tables locally. Test keyboard tab semantics, text selection and copy failure. |
| Change one item | Navbar actions, Popover list, Popup with ListInput or full-window text area, Dialog and Toast | Resolve the exact identity at action time. Inert background through dismissal. Escape keeps work. Restore trigger focus and announce errors and results. Test a late response after replacement. Don't assume durable revision IDs are available. |

Retain the template frame opt-in and launcher-owned top inset. Reserve the 44 pt window control and 8 pt phone gap on the first bar. Standalone owns its safe area. Verify open, dismiss and rotation with the real Apps launcher in both display modes, including floating desktop windows, after approval. A Swift fixture cannot validate same-origin framing, host clipping or browser keyboard transitions.

**Measured separately on unmodified main.** Built commit `536d237205703166c5a1af4b47c361862b902709` from a clean archive with Node 22.24.0. Used the repository's CardSkills fixture with app/public, touch emulation, light scheme and Playwright. WebKit 27.2 and Chromium 159.0.8154.6 opened release-check at 360×420, 402×874, 699, 700, 899 and 900×900, 1032×1376 and 1280×900 without horizontal document overflow. The 1280 window splits at 246 and 568, preserving the iPad proportions. At 700–899 the hidden Library is 238 wide. At 900 the first pane is 173 wide.

| Computed sample before scrolling | WebKit | Chromium |
| --- | --- | --- |
| Phone bottom .nc-search at 402 | Solid white, no filter | White at 78%, blur 20 px and saturation ×1.5 |
| Phone input | Transparent, saturation ×1.8 and blur 16 px | Same |
| Tablet open .nc-search at 1032 and input | Transparent parent without filter. Grey input at 12% with saturation ×1.8 and blur 16 px | Same |
| Phone .toolbar and .navbar-bg | No filter on the elements. Each ::before has blur 2 px | Same |

**Judgement.** The solid WebKit parent can hide the child's blur. Chromium may already composite two or more effects. Neither measurement proves legibility or native optics. System refraction, scroll edge transitions, keyboard avoidance and dialog roles don't carry over automatically. Use a single frame treatment and flat inner controls where supported, or a solid semantic surface and separator when unavailable or reduced. Recheck actual computed styles, scrolling fills, focus, reduced effects and text contrast inside Apps before proposing any shared change. Research documented v9 options first and seek approval for any gap.

## Decisions still needed

- Trial the proposed toolbar and file selection against the current menu and file navigation. Should a supporting file stay in the same reader with a checkmark and explicit SKILL.md row, or retain its own Back destination per story 002? Keep the current story until decided.
- Approve or reject the relative pane widths, Library presentation, larger segments, metadata treatment and visibility of Copy on wide screens. Preserve the approved shared blue until contrast and any token change have been reviewed across the portfolio.
- Decide how to handle a stale write when the host cannot supply stable file identities and revisions, whether a search should close an excluded reader and how a refused draft should behave if the window closes. Keep live agent, permission and conflict semantics out of scope for this fixture.

The [migration decision](https://flying-dice.atlassian.net/browse/NEOC-580) still needs an explicit product-owner response and versioned packet. Separate any approved implementation from this draft.

## Related

[Browse](../stories/001-browse-skills.md) · [Read](../stories/002-read-a-skill.md) · [Search](../stories/003-find-a-skill.md) · [Add](../stories/004-add-a-skill.md) · [File changes](../stories/005-edit-a-skill.md) · [Discard](../stories/006-keep-or-discard-changes.md) · [Delete](../stories/007-delete-a-skill.md) · [Recovery](../stories/008-recover-from-a-failure.md) · [Editor](../stories/011-edit-a-file.md) · [Tags](../stories/012-browse-by-tag.md) · [Copy](../stories/013-copy-skill-text.md) · [Three panes](../decisions/005-three-columns-that-collapse-to-a-stack.md) · [One file per save](../decisions/006-save-each-file-on-its-own.md) · [Opaque reading surface](../decisions/010-reading-text-sits-on-white.md)
