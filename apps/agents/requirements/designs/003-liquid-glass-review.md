---
type: design
---

# Agents in Liquid Glass: verification, review and handoff

*Part of the proposed [Agents in Liquid Glass](003-liquid-glass.md) design. Not approved.* [Overview](003-liquid-glass.md) · [Design](003-liquid-glass-design.md) · [States](003-liquid-glass-states.md) · [Verification and review](003-liquid-glass-review.md)

## Verify

**Round 4 verification.** The [automated review](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/merge_requests/8#note_23604) covered the six-file SwiftUI prototype and the handoff. The revised build passed 230 self-tests and ten simulator UI cases. The original 122-image ZIP remains unchanged. Two additional iPhone 17 captures show the unavailable states below.

| Reproduction | Observed outcome |
| --- | --- |
| Switch away from the queue, return, then select the open chat again on iPad Pro. | Allow Once was disabled at the first check on return and enabled after the pause. Reselecting the current chat kept it enabled. |
| Open [Docker unavailable](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/1c49a904a39bd8e07e0ae963e70fc704/agents-stop-dockerdown.png) using `chat:11,dockerdown` or [removed agent](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/3ccb201668ee2289c10f0d77b65710dc/agents-stop-permission2.png) using `orphan,permission2`. | Each command stayed on its card. The panel pointed to the menu. Tapping Stop there marked the request stopped. |
| Open `fleet,form:remote,fleet-draft,save`, change Build Bot to Build BotEU and save. | Editing the name cleared the refusal. A [late field write](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/merge_requests/8#note_23648) initially left a blank form open. After the fix the sheet disappeared and the saved row remained. |

The model checks include a pair of one-time options, a guarded second answer, rejected saves and repeated launch of the same model. Changes to the footer now request an announcement for each new error. VoiceOver delivery has not been tested.

**Round 2 verification.** The iOS 27.2 simulator ran 188 self-tests with no failures, up from 168 in the first build. The additional checks cover arming, stale actions, option scope and independent queue selection.

Three temporary XCUITests exercised the iPhone 17 simulator. To repeat the checks, launch with the indicated keys.
- In `chat:11,permission2`, tap Allow Once. Check the next Allow Once immediately and again after one second. It must start disabled and become enabled. Refuse to return to the composer. The immediate check failed on daa1fae.
- In the same fixture, tap Next request and refuse only the file write. Check that Always Allow returns for the first request, Next request disappears and Stop restores the field.
- In `longcontent`, rotate to landscape and tap Stop. Check that the field returns.

**Round 3 verification.** The iOS 27.2 build passed all 221 model and colour checks, including 28 Fleet checks. A temporary XCUITest target outside the repository ran the three round 2 cases on iPhone 17 and the four additional checks below. All seven passed. The [review thread](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/merge_requests/8#note_22838) records the retest.

| Device | Steps | Observed |
| --- | --- | --- |
| iPad Pro 13-inch | From `chat:11,permission2`, tap Next, change chats, return, then tap the selected chat again. | Allow Once stayed enabled on reselection after the pause. The test does not establish the precise time of the chat switch. |
| iPhone 17 | In `chat:12,arrival`, type “draft”, wait for a request and refuse it. | The field returned with “draft”. |
| iPhone 17 | In `fleet`, open Build Bot, edit and cancel. | The detail identified Build Bot, Send was disabled and Cancel returned to the same detail. |
| iPhone 17 | In `fleet`, use Add and choose Remote. | Container and Program were disabled. Remote opened a three-field form. |

**Round 3 findings**

The review compared the approved card and current Fleet captures with the conversation pilot. The pilot omitted the shipping registry flow. The same native layout now covers it. In the first phone build even a normal registration address lost its host in the middle. The revised card stacks labels over values, and the full sample address is visible on all three devices. Fleet credential errors no longer direct people to a missing Token field. The refusal fixture retains the registration draft and puts the error under Name. The disabled field and message share one glass surface.

The six revised queue captures show a visible Next label beside the request count. The command stays in the bar for the selected request, and the unanswered card retains its command. The text cue addresses the earlier mismatch between instructions and the icon-only button. Participant testing is still needed to determine whether people discover it.
- **Reselection bug.** An iPad XCUITest found a bug that predates round 3. The steps were `chat:11,permission2`, Next request, the nightly build chat, back, wait, then a tap on the open chat's row. After that tap, Allow Once stayed disabled. The sidebar's selection reopened the chat, which disarmed the bar, and the arming task, keyed by the same request, never ran again. Choosing the open chat or blank chat in the sidebar now only shows it. `open` still reopens explicitly. Self-test checks were added.
- **Next control.** Next request reads "→ Next", then "Next", and falls back to the arrow alone when space is tight. It keeps the label "Next request" and a 44-point target.
- **Arrival state.** `--keys chat:12,arrival` makes a request arrive 1.5 s after the first non-blank text is typed, if the chat is still open. The draft is kept. This is for brief task 0.

Still to test with people are a request arriving while typing, rapid repeated taps, switching chats mid-pause and discovering Next request. See [the MR discussion](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/merge_requests/8#note_22807).

**Contrast of colours as given** (self-test; full values in its `INFO` lines):

| Pair | Light | Dark |
| --- | --- | --- |
| White on the person's bubble | 5.57 | 6.35 |
| Tint text on the ground / on the sidebar | 5.57 / 4.99 | 7.42 / 7.42 |
| Secondary text on five grounds | all ≥ 4.5 | all ≥ 4.5 |
| System secondaryLabel on the ground (why the stronger grey exists) | 3.44 | 6.36 |
| Kind symbols on their tiles (three kinds, two grounds) | all ≥ 3 | all ≥ 3 |

**Contrast of rendered fills** (pixel read from the captures, white label on the fill):

| Control | Light | Dark |
| --- | --- | --- |
| Allow Once (first build, tint #0066CC) | #007CD4, 4.31 (fails) | #0074D0, 4.75 |
| Allow Once (previous glass tint #00509F / #0A5BC4) | #0065AE, 6.00 | #0074D0, 4.75 |
| Round 2 flat Allow Once, Try Again and Retry (iPhone 17) | #00509F, 7.93 | #0A5BC4, 6.35 |
| Send | #0065AE, 6.00 | #0072CE, 4.88 |
| iPad selection pill (first build / now) | #007CD5, 4.30 (fails) / #0065AE, 6.00 | #0072CF, 4.87 |

**Size.** Send measured 45 points in the original capture. The revised Stop and Next request controls each have a 44-point frame.

**Captures** (`--keys` launches, simctl screenshots, 9:41 status bar): 122 images across 36 phone states, 16 iPad Pro 13 states, 7 iPad mini states and 2 additional phone states at the largest accessibility text size with Increase Contrast, each in light and dark. Round 3 added 14 Fleet captures and refreshed all six two-request captures. The other 102 images are retained from the earlier rounds.

Fixed while capturing (**Measured**, recaptured):
- the first build stacked the options one per row even when they fitted on one row
- gaps in the tools row
- secondary text contrast
- the dark selection pill and filled buttons
- the ⓘ popover clipped at the iPad's leading edge
- a stray "No Chats" in the empty state
- the remove question anchored to a row off screen
- the type picker's height
- at the largest text size, rows cut names to four letters and chat times were cut

## External review

An independent reviewer (a separate model instance, read-only, given the vault, the prototype and the captures but not this page's conclusions or the web implementation) reported 15 findings. Each disposition is below. Fixes were rebuilt, self-tested and recaptured.

| # | Finding | Severity | Disposition |
| --- | --- | --- | --- |
| 1 | The answer bar cut the command in the middle, so a person could allow a command they could not read whole while the card's copy was hidden behind the bar | High | **Fixed.** The bar shows the whole command in a box that scrolls sideways (`chat`, `longcontent`) |
| 2 | A request arriving morphs the field into a full-width Allow Once, so a tap meant for the field could grant permission; the draft and keyboard vanish without notice | High | **Fixed** with a 0.8 s pause before the options take taps. The draft is kept and returns. Risk added to [decision 014](../decisions/014-the-composer-answers-a-waiting-request.md); a usability test task covers it ([brief](004-liquid-glass-brief.md)) |
| 3 | Story criteria were edited in place before approval | High | **Corrected.** Approved text restored; the proposals are under [Proposed story changes](003-liquid-glass-design.md#proposed-story-changes) |
| 4 | Nothing announced requests or errors; ⓘ folded into the row for VoiceOver; the handoff stated announcements as fact | High/medium | **Fixed in the prototype** (announcements posted; ⓘ is its own element). **Open:** not heard with VoiceOver; the handoff says so |
| 5 | Confirmation popovers showed no Cancel or Keep Editing | Medium | **Fixed.** Safe choices are visible buttons. The discard popover covering ✕ on the phone is the system's placement (accepted) |
| 6 | Stop and Send under 44 points; the page claimed otherwise | Medium | **Fixed and measured** (Send 45, Stop 50) |
| 7 | Evidence labelled Measured that was not: rendered glass contrast, a "floating glass sidebar", wrong check counts, unlisted custom glass, Add Agent called filled, a 75% / 78% mismatch | Medium | **Corrected.** Rendered fills measured (one failed and was fixed); sidebar described as captured; counts restated; custom glass listed; Show Earlier Messages is no longer glass; [decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md) corrected |
| 8 | Bar text over content may be unreadable; Increase Contrast and Reduce Transparency untried | Medium | **Partly addressed:** Increase Contrast captured. **Open:** Reduce Transparency, and a worst-case measure |
| 9 | A long agent name cut the kind off the bar's subtitle | Medium | **Fixed:** "Kind · Name" |
| 10 | Long agent-supplied option labels could overflow the bar | Medium | **Fixed:** labels wrap in the last arrangement; long-label fixture added (`longcontent`) |
| 11 | Environment and MCP rows could not be edited | Medium | **Fixed:** edited in place |
| 12 | White row text chosen by device, not layout | Medium | **Fixed:** follows whether the split is collapsed |
| 13 | The index NFRs, decision 013's composer ground and the empty state's filled action were not reconciled | Low/medium | **Fixed:** proposed NFR edits listed; the iPad empty state's Add Agent is plain glass and the sidebar no longer repeats the message |
| 14 | The half sheet cut off the type note; type names in tint | Low/medium | **Fixed:** 560-point sheet; names are labels. iPad sheet placement is the system's (accepted) |
| 15 | Lists showed under "didn't load"; the port was cut on iPad mini; no sign that code scrolls; blank chat sat low | Low | **Fixed** (lists hidden, port and path kept, trailing fade, blank chat centred). The + floating over the last row is the bottom toolbar's glass, and the list scrolls clear of it (accepted) |

### Review round 2 (MR review)

Built and checked on the simulator. See [Verify](#verify) for scope and remaining work.

| # | Finding | Disposition |
| --- | --- | --- |
| R2-1 | The pause and announcement were view state started `onAppear`: a second request, or the same request place in another chat, reused the armed panel without a new pause or announcement; the timer could not be cancelled; a tap could land on a request that had changed | Arming moved to the model, keyed by chat and transcript place, started by a cancellable `task(id:)`. The model refuses unarmed, stale, unoffered or post-Stop taps. Self-test checks added |
| R2-2 | Glass nested in glass: the answer panel's Stop and options, Docker's Try Again and the load banner's Retry | Each panel is one glass shape; the controls inside are flat (`bordered`, `borderedProminent`, a flat round Stop) |
| R2-3 | The command shown twice while a request waits; the panel could grow without bound at large text sizes or short heights | The card defers the command to the bar while the bar answers that request, and keeps it otherwise. The panel is capped and scrolls under a pinned header with Stop |
| R2-4 | The first allowing option was filled, so an agent listing "Always Allow" first had a persistent grant emphasised; order was assumed | Only the first explicit allow-once in the supplied order is filled. Persistent options are plain, with a VoiceOver hint |
| R2-5 | A person could only answer the oldest request | Next request selects another pending request and restarts the delay. Answering affects only the highlighted card. |

## Handoff specs for Framework7

The web UI uses Framework7 Svelte 9.4 with the iOS theme ([design 002](002-framework7-svelte.md)). Use the framework components and verify them in the host.

**Web fidelity is a CSS approximation.** Framework7's "glass" is CSS (`backdrop-filter`, tints and borders), not the system material. The captures on this page are the target, not what the browser will draw, and no web capture has been compared with them. One known defect: in the 9.4 bundle, the `.ios .messagebar textarea` rule refers to `--f7-glass-backdrop`, which the bundle does not define, so the composer field's backdrop may silently fall back to none. The web build must verify the **computed** styles (`getComputedStyle` on the messagebar, its textarea, the toolbar and the answer panel: `backdrop-filter`, `background-color`, `border-radius`) in Chromium and WebKit, in both appearances, rather than trusting the source CSS. Keep the same no-nesting rule: one glass surface for the bar, flat controls inside it.
An [isolated computed-style check](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/merge_requests/8#note_22808) with the 9.4.0 bundle returned `backdrop-filter: none` on the textarea in WebKit 27.2 and Chromium 159. Verify component imports and the computed result in the actual host before acceptance.

| Part | Framework7 | Notes |
| --- | --- | --- |
| Split | `View` with `masterDetailBreakpoint: 700` (or the approved width); sidebar `Page` with a large-title `Navbar` | The sidebar is grey and the reading pane white (house style). The selected row is a solid capsule in the fill blue with white text |
| Agents and Chats | Inset `List` of media `ListItem`s; `BlockTitle` "Chats" | ⓘ is a separate `Button` after the row's link; it opens a `Popover` with the details and a filled round **Edit Agent…** |
| Add Agent | A bottom `Toolbar` with one glass round `Button` (+) at the trailing edge, at every width | ⌘N |
| Chat bar | `Navbar` with a title and a subtitle ("Kind · Name"); trailing group with `•••` opening a `Popover` menu (Edit Agent… where available, Stop if Docker or a removed agent occupies the bar during work, Delete Chat in red last) | Back only when narrow |
| Transcript | `Messages`; product rows for the agent's parts | Plain ground; column at most 760 px; code and tables `overflow-x: auto` inside their box with a trailing fade |
| Permission card | `Card` (content, not glass), orange wash | Status line in place of buttons |
| Composer bar | `Messagebar` in the page's bottom toolbar, its area replaced by the answer, Docker or removed-agent panel | The one place the design needs the toolbar's glass to hold more than a field. If Framework7 cannot render it as one glass shape, a `Toolbar` with a glass block is next best (house style: no hand-made blur) |
| Answer options | Flat round `Button`s inside the one glass panel: only the first option, in the agent's order, whose ACP kind is `allow_once` gets `fill`, the rest plain (never fill `allow_always`); one row when it fits, else one per row with wrapping labels. Disable the options for 0.8 s per request (keyed by chat and request), restarting the pause whenever the chat is shown again even when the key is unchanged, and drop any click whose request is no longer the one shown | A pinned header with Next request (cycles selection and restarts the pause) and a flat round Stop of at least 44 px; the title, the whole command in a sideways-scrolling `<pre>` and the options scroll inside a `max-height` panel |
| Type picker | `Sheet` tall enough for its note, stepping to full when a type is chosen; Popup from 630 px | |
| Form | Inset `List` with `ListInput`s; environment and MCP rows editable in place; errors in the footer in red; Save disabled until valid | ✕ and ✓ in the navbar's groups |
| Questions | `Popover` anchored to the asking button on every width, with the safe choice as a visible button, or `Dialog` where a popover cannot anchor | Focus starts on the safe choice |

Keyboard and assistive technology (all **Judgement**; nothing was driven):
- Keys: ⌘N, ⌘Return, ⌘. and ⌘S, as above.
- The answer panel is a region named "Permission request: <title>". A new request, a send or form error and a load failure are announced with a live region.
- Each agent row is one element with its name, kind and subtitle, and its ⓘ is a separate element.
- Each chat row is one element with its title, agent and time.

## Known limits and decisions needed

1. **Approve or reject this redesign** as a whole against the approved baseline. It departs from the approved card in the answer bar, Add Agent's place, the kind symbol, the bar subtitle and the confirmation style.
2. **[Decision 014](../decisions/014-the-composer-answers-a-waiting-request.md):** answer requests in the composer instead of on the card. Confirm the 0.8 s pause, and whether people expect to choose which of two waiting requests to answer (brief, task 4).
3. **Return in the composer** starts a new line, as the platform's multi-line fields do, and ⌘Return sends. This is a vertical text field with a ⌘Return shortcut on Send; no key was pressed in the simulator (Judgement). It answers the open question on Return in favour of `INPUT-08`; confirm it.
4. **iPad split threshold:** the system's size class, not exactly 700 points. Confirm that, or the web build keeps 700.
5. **The [proposed story and NFR changes](003-liquid-glass-design.md#proposed-story-changes).**
6. **Round 2** is a proposal. See [verification](#verify). The [approved baseline](approved.md) is unchanged.
7. **Web fidelity:** a CSS approximation, with a known undefined `--f7-glass-backdrop` in the 9.4 messagebar; computed-style checks are required ([Handoff](#handoff-specs-for-framework7)).
8. **Not tested:** hardware keyboards, VoiceOver, Reduce Transparency, narrow iPad windows and 360 points.
9. **The Fleet variant** ([story 020](../stories/020-manage-remote-registrations-in-fleet.md)) is now in the prototype (`--keys fleet`). Its focus rules remain unmodelled. The UI cases above cover only part of the registration workflow. See [The Fleet variant](003-liquid-glass-design.md#the-fleet-variant-story-020) and its decisions needed.
10. The open questions in the [index](../index.md#open-questions) are unchanged unless named above.

## Related

- Story: [Browse agents and chats](../stories/001-browse-agents-and-chats.md)
- Story: [Add an agent](../stories/002-add-an-agent.md)
- Story: [Keep or discard unsaved form changes](../stories/008-keep-or-discard-form-changes.md)
- Story: [Start a chat](../stories/009-start-a-chat.md)
- Story: [Send a message and follow the reply](../stories/010-send-a-message-and-follow-the-reply.md)
- Story: [Answer a permission request](../stories/011-answer-a-permission-request.md)
- Story: [Stop the agent](../stories/012-stop-the-agent.md)
- Story: [Give an agent environment and MCP servers](../stories/015-give-an-agent-secrets-and-tools.md)
- Story: [Use agents when Docker is not available](../stories/017-use-agents-when-docker-is-down.md)
- Story: [Manage remote registrations in Fleet](../stories/020-manage-remote-registrations-in-fleet.md)
- Decision: [The composer answers a waiting request](../decisions/014-the-composer-answers-a-waiting-request.md)
- Decision: [Glass is for controls; content stays solid](../decisions/015-glass-is-for-controls-content-stays-solid.md)
- Decision: [Permission requests are answered in the conversation](../decisions/009-permission-requests-are-answered-in-the-conversation.md)
- Decision: [Long content stays inside its box](../decisions/013-long-content-stays-inside-its-box.md)
- Design: [Design brief: Agents in Liquid Glass](004-liquid-glass-brief.md)
- Design: [Agents window](001-agents-window.md) (the earlier design, whose engine this carries over)
- Design: [Approved OS 27 baseline](approved.md)

[Overview](003-liquid-glass.md) · [Design](003-liquid-glass-design.md) · [States](003-liquid-glass-states.md) · [Verification and review](003-liquid-glass-review.md)
