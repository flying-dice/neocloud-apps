---
type: design
---

# Agents in Liquid Glass: design

*Part of the proposed [Agents in Liquid Glass](003-liquid-glass.md) design. Not approved.* [Overview](003-liquid-glass.md) · [Design](003-liquid-glass-design.md) · [States](003-liquid-glass-states.md) · [Verification and review](003-liquid-glass-review.md)

## How it was designed, and what the evidence is worth

- **What changed and what didn't.** The product is the same. The prototype extends the engine and checks from [prototype/Agents.swift](../prototype/Agents.swift) (design [001](001-agents-window.md)); the views are new. Two decisions are proposed with it, [014](../decisions/014-the-composer-answers-a-waiting-request.md) and [015](../decisions/015-glass-is-for-controls-content-stays-solid.md), with changes to four stories' criteria and two of the index's NFRs.
- **Why a new prototype.** The earlier prototype was a macOS app rendered by `ImageRenderer`. It cannot draw Liquid Glass, so it drew its own flat bars, dialogs and menus. Glass is drawn by the system at run time, so this prototype runs on iOS and is captured from the simulator. The system's own navigation split view, toolbars, sheets, popovers, menus and confirmation dialogs are used, and none is redrawn.
- **Evidence labels.** **Measured**: a self-test line, a capture, or a pixel read from a capture produced it. **Judgement**: reasoning, untested. **Reviewed**: the independent reviewer found or confirmed it (see [External review](003-liquid-glass-review.md#external-review)).
- **Scope of testing.** Captures use scripted launch states. Separate simulator UI tests covered queued permissions, switching chats, typing through an interruption, Stop in landscape and Fleet registration controls. VoiceOver, Reduce Transparency, Reduce Motion, hardware keyboards, narrow iPad windows and 360-point layouts remain unverified. No participants have tested the design yet. All data is simulated.

## Discover

The people, needs and stories are unchanged from [design 001](001-agents-window.md#discover). What changed is the platform:

| Context | Consequence (Judgement unless marked) |
| --- | --- |
| iOS and iPadOS 27 draw controls in Liquid Glass: bars float over content, and the content scrolls under them with a soft edge | Flat grey bars, hairlines and hand-drawn dialogs now look out of place beside the system |
| A chat is long and read from the bottom, with the composer at the bottom | The composer is the control people use most. It should float, in thumb reach, and say what the agent needs next |
| Confirmation dialogs in iOS 27 are anchored glass popovers on the phone as well as the iPad, and they hide a cancel-role button (**Measured**: the `delete-chat`, `discard` and `remove-agent` captures) | Story 008's "action sheet at narrow widths" no longer describes the platform, and the safe choice must be a visible button |
| The system's light-mode secondary label is 3.44:1 on white (**Measured**, self-test `INFO`) | The vault asks 4.5:1 of text, so secondary text needs its own colour |
| Glass renders a tint lighter than the colour given: #0066CC came out #007CD4, 4.31:1 under white (**Measured**, pixel read) | Filled controls need a darker blue than flat fills |

## Define

Principles (Judgement):

1. **Content first, glass above it.** Glass is the control layer only; everything read stays solid ([decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)).
2. **The system's glass, never an imitation, and never glass on glass.** Custom glass is limited to the composer bar (or the one panel that replaces it) and its round Send button, the send-error capsule above it, and the load-failure banner. Controls inside a glass panel (the answer's options and Stop, Docker's Try Again, the banner's Retry) are flat.
3. **Edge to edge.** The transcript runs under the bars and the composer, with no grey bars and no hairlines.
4. **The bar at the bottom says what is needed next.** It holds a message, the answer to a request, what to do about Docker, or why a chat cannot continue ([decision 014](../decisions/014-the-composer-answers-a-waiting-request.md)).
5. **At most one prominent action**, always in the same blue.
6. Carried over: one step from opening the window to writing; the conversation leads and the machinery is quiet; a secret is never shown back; a command is read whole before it is allowed; fewer panes at narrower widths, never fewer functions.

| Criterion | Tied to | Result |
| --- | --- | --- |
| Story rules (browse, add, remote, container, program, edit, remove, discard, start, send, permission, stop, come back, delete, environment and MCP, skills, Docker, failure) and long content | Stories 001 to 018, decision 013 | **Measured**: 125 self-test checks carried over from design 001, all pass. The "013" group holds both story 013's checks and decision 013's long-content rules, now measured with UIKit's monospace metrics. Wrapping and cutting are checked **by capture** (`longcontent`, `longcontent-code`, `longcontent-list`, `longcontent-form`) |
| The composer answers the selected request (initially the oldest), the next takes its place, then the message field returns | Decision 014, story 011 | **Measured**: `D014` checks, and **by capture** (`chat`, `permission2`) |
| Each request starts disabled and rejects stale taps | Decision 014 | **Measured** with model checks and a simulator UI test of the handoff. Exact timing and announcements still need usability testing. |
| Only explicit allow-once can be prominent | Story 011, proposed amendment to decision 009 | **Measured** with the option-kind checks |
| Full command remains available in the panel | Story 011, decision 013 | See the updated chat and long-content captures. Test scrolling to the end with participants. |
| Text ≥ 4.5:1 and symbols ≥ 3:1 on their ground, both appearances | Accessibility NFR | **Measured**: 40 self-test checks from the colours as given, all pass; and pixel reads of the rendered glass fills (table in [Verify](003-liquid-glass-review.md#verify)) |
| Text on glass over moving content | Accessibility NFR | **Not measured.** Glass takes its colour from what is under it, so no single ratio exists. Increase Contrast makes the glass near opaque (**by capture**, `chat-ax`) |
| Targets ≥ 44 points | `LAYOUT-03` | **Measured** by pixel extent: Send 45, the answer bar's Stop 50, ⓘ 44 × 44 by frame. Other controls are the system's |
| Nothing widens the page | No-sideways-overflow NFR | **By capture** at 402 and 744 points and at the largest accessibility text size; 360 **not tested** |
| Requests and errors are announced | Stories 011 and 018, accessibility NFR | The prototype posts an announcement when a request reaches the bar, when a send or form error appears, and when the lists fail to load. **Not heard**: VoiceOver was not run |

## Develop

| Decision | Options | Evidence | Verdict |
| --- | --- | --- | --- |
| Where glass goes | Glass behind everything (bubbles and cards as glass); glass on the bars only; glass on the control layer, including the composer and what it becomes | Glass behind messages would put long reading on a changing ground, against Apple's guidance and the house style (Judgement). The third was built | Control layer only ([decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)) |
| Window structure | Keep design 001's sidebar of agents and chats; a tab bar (Agents, Chats); three columns | A tab bar splits two ways into one conversation that decision 005 keeps together, and a third column holds nothing (Judgement). The system split view was built: the iPad captures show the sidebar as a full-height column beside the chat, and the phone shows a stack (**Measured**, captures) | `NavigationSplitView`, sidebar then chat (decision 005 kept) |
| Where a permission request is answered | On the card (decision 009, the baseline); on the card and in the bar; in the bar only | The bar is always in view, holds the only thing the person can do while a request waits, and sits in thumb reach; two places to answer one question was rejected (Judgement). Built: bar only (**Measured**, `D014` checks and captures). The review found the first build cut the command in the bar and could turn a tap meant for the field into an approval; both are fixed (see [External review](003-liquid-glass-review.md#external-review)) | The composer answers ([decision 014](../decisions/014-the-composer-answers-a-waiting-request.md)) |
| How the answer's options fit | One row always; one per row; one row when they fit, else the filled option alone and the rest beside each other, else one per row with labels wrapping | One row did not fit three options on a 402-point phone, and one per row made the bar half the screen tall (**Measured**, first capture). The middle arrangement assumed the first option was the filled one, which no longer holds (round 2) | One row when it fits, else one per row with labels wrapping. The panel is capped (380 pt; 440 at accessibility sizes; 190 on a short screen) and its title, command and options scroll under a pinned header with Stop |
| Which option is filled | The first allowing option (first build); an option the agent marks allow-once | The first build filled "Always Allow" whenever an agent listed it first, emphasising a persistent grant (**Reviewed**, round 2) | Only the first explicit allow-once in the supplied order is filled; none otherwise. Persistent options are plain and carry a VoiceOver hint |
| Add Agent | The last row of the agent rows (baseline); top-trailing on wide screens and bottom on the phone; bottom-trailing at every size | A sidebar column reports a compact size class even on iPad, so a size-class switch put it at the bottom there anyway (**Measured**). One place at every size follows "the same at every size"; Notes and Mail put creation in the bottom toolbar (Judgement) | Glass + at the list's bottom-trailing corner, ⌘N |
| Picture-less agents | Initials on a hashed colour (design 001); the kind's symbol on a pale tile of the kind's hue (approved card) | The approved card shows the kind's symbol, which also tells the kinds apart at a glance (Judgement) | Kind symbol; a picture replaces it |
| Agent in the chat's header | A strip above the transcript (design 001); the bar's subtitle, name first; the subtitle, kind first | With the name first, a long name cut off the kind (**Reviewed**, `longcontent`) | Bar subtitle "Kind · Name" |
| Type picker | Full-height sheet; half-height sheet; a sheet tall enough for the three types and the note | The half sheet cut off "You can't change an agent's type…" (**Reviewed**, `add`) | 560-point sheet that grows to full height with the form |
| Fill colour | System blue; the shared NeoCloud blue everywhere; the shared blue for text and darker blues for fills | White on #409CFF (the shared dark blue) is 2.8:1 (computed), and glass renders #0066CC as #007CD4, 4.31:1 (**Measured**) | Text #0066CC / #409CFF; flat fills (the person's bubble) #0066CC / #0A5BC4; glass and in-panel fills #00509F / #0A5BC4 (roles table in [decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)) |
| Secondary text | System `secondaryLabel`; a stronger grey in light mode | System is 3.44:1 on white (**Measured**) | 60, 60, 67 at 78% in light (≥ 4.5:1 on all five grounds measured); system value in dark |

## The design

### iPhone (402 × 874)

<img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/2a2f56d00323300c1a4a875290721909/agents-iphone-list-light.png" width="200" alt="The Agents list on iPhone in light: a large title, a card of three agents with kind tiles and info buttons, a card of four chats, and a glass plus button at the bottom right"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/9b586981038addec1cd9e223764d114c/agents-iphone-chat-light.png" width="200" alt="A chat on iPhone in light: glass back and menu buttons around the title and 'Container · Claude Code', the transcript running under them, a permission card reading Answer below, and the glass answer bar at the bottom with the request's title, its whole command, Allow Once filled and Always Allow and Refuse beside each other"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/9cef93848425cb63e5636b4804435d30/agents-iphone-chat-dark.png" width="200" alt="The same chat in dark"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/3ab5f91b6d6eb83a315651169722acf3/agents-iphone-add-light.png" width="200" alt="The New Agent sheet over the list, offering Remote, Container and Program, with the note that the type can't be changed">

### iPad Pro 13-inch (1032 × 1376)

<img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/7df8037460b551cc7fda78f70a9b9c71/agents-ipad-13-chat-light.png" width="420" alt="iPad in light: the sidebar with agents and chats, the open chat selected in a blue pill, and the chat with its glass answer bar"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/f8272c0dcb7cf2c430b8bab020eb3ff6/agents-ipad-13-chat-dark.png" width="420" alt="The same on iPad in dark">

### Largest accessibility text size, with Increase Contrast

<img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/49105be3fa877ba0f88e1398927b4f60/agents-iphone-list-ax-light.png" width="160" alt="The list at the largest accessibility text size: each agent row stacks its tile and info button above its name and subtitle"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/dd7ff0a2c8adc4319ca355b53228fe4e/agents-iphone-list-ax-dark.png" width="160" alt="The same in dark"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/6d0335837cdc07903fe0e34fc7a92b80/agents-iphone-chat-ax-light.png" width="160" alt="The answer bar at the largest text size: one option per row, Always Allow wrapping"> <img src="https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/d0a8ea4add5fac5f5bd9408d04cc726b/agents-iphone-chat-ax-dark.png" width="160" alt="The same in dark">

### States

The state captures, the ZIP of all PNGs and the scale note are on [States](003-liquid-glass-states.md#states).

### The parts

- **Sidebar.** The system sidebar list: a card of agents (tile, name cut at the end, subtitle, and a separate ⓘ button 44 × 44), then **Chats** (title, agent, time, and a turning dotted circle for work in the background). A remote address keeps its port and path and loses the middle of its host. On iPad the sidebar is a full-height column beside the chat, and the open chat or blank chat's agent is a blue pill with white text. On the phone it is the root, with the large title Agents. The glass **+** (Add Agent, ⌘N) is bottom-trailing at every size. At accessibility text sizes an agent row stacks its tile and ⓘ above its name, and a chat row puts its time under its title.
- **Chat bar.** The system bar, inline: the chat's title, and under it "Kind · Name" ("Removed agent" for an orphan). Back is the system's glass chevron on the phone. The trailing glass **•••** menu holds Edit Agent… and, last and red, Delete Chat. While the agent still waits but Docker's state or a removed agent's note takes the bar (which then has no Stop), the menu also offers **Stop** (⌘.), and the panel says so.
- **Transcript.** On the plain ground, a readable column at most 760 points wide, scrolled to the newest end, running under both bars with the system's soft scroll edge. The person's messages are blue bubbles with white text. The agent's turn starts with its tile and name, then:
  - Markdown text
  - a collapsible Thought
  - a Plan card
  - one quiet tools row ("3 tools: … and 2 more", with only the first tool cut, in the middle)
  - changed-file rows (path cut in the middle, +added in green, −removed in red)
  - notes, centred in small type
  - Working… or Waiting for you… at the end.

  Code and tables scroll inside their own box, which fades at its trailing edge to show there is more. Show Earlier Messages is a plain text button.
- **Permission card.** Solid, washed in orange with an orange edge while it waits. It shows the hand, "Permission request" and the title (wraps). The whole command, in a box that scrolls sideways, is on the card except while the bar is answering that request: then it is shown once, in the bar, which stays on screen however the transcript is scrolled. Then one of "Answer below", "Waiting · select Next request below", "Waiting for an answer" (when Docker or a removed agent takes the bar), "You chose Allow Once." or "Stopped before you answered.".
- **The composer bar** is one glass container. It shows one of these:
  - **The message field:** interactive glass that grows to five lines, with the round filled Send button. Send becomes Stop while the agent works, ⌘Return sends and ⌘. stops. "Write something first." and send errors float above it as a small glass capsule in red, and are announced.
  - **The answer:** one glass panel with flat controls inside it. A pinned header (“Permission request” (shortened to “Request” when space is tight), a position and a text **Next** button when others wait, and a flat round Stop of 44 points), then the request's title, its **whole command** in a box that scrolls sideways, and the options in the agent's order. Only the first option in agent order explicitly marked as allowing once is filled; persistent and unknown-scope options are plain. Past its height cap the panel scrolls, so the header and Stop stay in view. Each request is identified by its chat and its place in the transcript. Its options take no taps for 0.8 s after it reaches the bar, restarting for each new request and each chat switch, and the model refuses any tap that is not for the request now shown and armed. The request is announced once each time it reaches the bar. Next request cycles through waiting requests, highlights the corresponding card and resets the delay without answering. A draft typed before the request arrived is kept and returns with the field.
  - **Docker isn't running:** the explanation, a field for another Docker address, and a flat filled Try Again.
  - **A removed agent's chat:** "This chat can't continue", with why.
- **Sheets.** Add Agent opens the type picker as a 560-point glass sheet ("Where does the agent run?", three rows with tile and description, "You can't change an agent's type after you add it."). Choosing pushes the form and grows the sheet to full height. The form has a glass ✕ and a filled ✓ (Save, unavailable until valid, ⌘S). Then a header row with the tile and Name, then Connection, Container or Program, Work Folder, Environment, Skills and MCP Servers. Environment and MCP rows are edited in place: name and value, or name with a key toggle for a keychain service and account; an MCP server's name, Program or Web, and command or address. Errors appear in red in the section's footer and are announced. Remove Agent comes last, in red, when editing. A dirty sheet cannot be swiped away.
- **Questions.** Delete Chat, Stop the work in the background, Discard Changes and Remove Agent are system confirmation dialogs, anchored as glass popovers to the button that asked. Each shows its safe choice (Cancel, or Keep Editing) as a visible button, and tapping outside also cancels. On the phone the discard popover covers the sheet's ✕ and title while it is open.
- **Empty states.** On the phone, "No Agents" with one line names the three kinds. On iPad, the detail says "No Chat Open", names the kinds, and offers Add Agent as a plain glass button. The filled rounded action is reserved for recovery (index: Shared iOS controls).

### What never changes

Type follows the system's Dynamic Type styles (body 17, subheadline 15 and footnote 13 at the default size). The ground stays white or black for reading. There is one blue for tinted text and a small set of fill blues by role ([decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)), and a red for destruction and errors. Rows and the transcript look the same on the phone and the iPad; only the number of columns changes.

### Resizing

The system split view shows two columns when the window's width is regular, and one column with Back below that. Row colours follow whether the split is collapsed, not the device. On the iPad captures (744 and 1032 points) the sidebar sits beside the chat; on the 402-point phone it is a stack. The vault's 700-point rule becomes the system's size class, which switches at the system's own widths (Judgement; not measured).

## The Fleet variant (story 020)

The window that ships today is the remote-only Fleet release ([story 020](../stories/020-manage-remote-registrations-in-fleet.md)), not the full product. The first two review rounds left it out. The prototype now draws it as an opt-in mode, `--keys fleet`, from the same components, so a reviewer can judge the redesign against what people use now. Without `fleet` the full conversation pilot opens. The captures below show the proposed registration flow. See [verification](003-liquid-glass-review.md#verify) for what was exercised.

**Rationale.** Fleet is the same hierarchy with capabilities missing, so the redesign must show what is unavailable and why. It should not become a second app. Each part keeps its full-pilot place and states the missing capability where the person would otherwise try to use it.

**Path through it.**
1. **Registry.** The sidebar lists four realistic remote registrations (tile, name, address cut in the middle, separate ⓘ), then **Chats** with "No Chats". The glass + stays bottom-trailing. One stored address is longer than the 2,000-character limit, from before the limit.
2. **Detail.** A row opens the registration's detail, not a blank chat. It is selected as the blue pill on iPad and pushed with Back on the phone. The bar's title is the agent's name and its subtitle is "Remote registration", the same pattern at both widths. The reading ground shows the tile, name and "Remote agent". Below them, a solid inset card lists the address and work folder, each label above its value, and a flat **Edit Agent…** follows. Usual values wrap whole. A value over 240 characters is cut in the middle after four lines, with a note that Edit Agent… holds the whole value. VoiceOver reads the whole value.
3. **Disabled composer with its reason.** The composer's one glass panel says "Chat Isn't Available" and why (the deployment manages registrations only; chat needs an operator-approved ACP provider). The message field and Send sit beside the reason, flat and disabled. This follows decision 014's principle that the bar says what is needed next, and decision 015's one glass shape with flat controls.
4. **Info and edit.** ⓘ shows Type, Address, Work folder and "Chat: Not available here", with no token row, and **Edit Agent…**. The detail's ••• menu also offers Edit Agent….
5. **Add.** The type picker still shows Remote, Container and Program, with the fixed-type note. Container and Program are dimmed, show no chevron, take no taps and give the reason on a line of their own. Only Remote opens the editor. The proposed 660-point detent leaves the fixed-type note visible at the default text size in the phone and large iPad captures.
6. **Form.** Name, Address and Work Folder only: no picture, token, environment or MCP. The address note says credentials are refused, and the error for an address with credentials no longer points to a Token field. Errors appear in the section footer as you type: credentials in the address, a relative folder, an address over 2,000 characters after normalisation (trimmed, scheme and host in lower case), and a name over 80. Save also needs the folder. An unchanged stored address skips the length rule, so the legacy registration stays editable.
7. **Rejected save.** The prototype simulates the registry refusing a name another registration has. The reason appears under Name, the sheet stays open and every field is kept.
8. **Discard and remove.** A clean Cancel closes. A dirty Cancel offers Keep Editing and Discard Changes, as in the full pilot. Remove Agent asks "Remove ⟨stored name⟩?" with "It leaves the registry. The agent itself keeps running, and nothing on its side is changed." The title uses the stored name, so a renamed draft cannot name another agent in the question. The full pilot gets the same fix.

**Comparison.**

| | Approved baseline / installed Fleet window | Framework7 Svelte (current web) | This proposal in Fleet |
| --- | --- | --- | --- |
| Hierarchy | Registry and detail, two panes from 700 px | The same, from 700 px | The system split view, switching at the size class (decision needed 4) |
| Add Agent | Under the agent rows (wide), trailing above the list (phone) | The same | Glass + bottom-trailing at every size |
| Detail | Registration plus a disabled composer and the provider state | The same | Registration card on the reading ground; reason and disabled field in one glass panel |
| Unavailable kinds | Listed in the picker; only Remote opens | The same | The same, each with its reason on the row |
| Confirmations | Action sheet or popover by width | Framework7 dialogs | System dialogs anchored as popovers, with the safe choice visible |

**Limitations.** This is an in-memory prototype with no runtime APIs. The simulated rejection is a duplicate name, which story 020 does not require; it stands in for any refused Save. These are not modelled:
- Story 020's focus rules: Retry moving focus to Add Agent, focus surviving the 700 and 900 px layouts, and focus returning after dialogs.
- Routes (`/apps/agents`), cross-origin refusal and load-failure wording specific to Fleet. The banner is the full pilot's.
- Whether ⓘ or the detail's Edit Agent… is the clearer edit path. Both remain.

**Launch states for review** (`--keys`): `fleet`, `fleet,detail`, `fleet,detail:34`, `fleet,info` (phone) or `fleet,detail,info` (iPad), `fleet,add`, `fleet,form:remote`, `fleet,form:remote,fleet-draft,save`, `fleet,form:remote,fleet-draft,save,discard`, `fleet,edit,edit-dirty,discard`, `fleet,edit:34`, `fleet,remove-remote`, `fleet,empty`, `fleet,loadfail`. The `F020` self-test group covers the engine rules above. Accessibility identifiers for UI tests are `addAgent`, `chats.none`, `details`, `details.edit`, `fleet.detail`, `fleet.detail.title`, `fleet.detail.address`, `fleet.detail.folder`, `fleet.detail.edit`, `answer.next`, `fleet.reason`, `fleet.composer.field`, `fleet.composer.send`, `type.remote`, `type.container`, `type.program`, `form.name`, `form.address`, `form.folder`, `form.save`, `form.cancel` and `form.remove`. The system dialogs' buttons are found by label: Keep Editing, Discard Changes, Remove Agent and Cancel.

| Device | Launch with `--keys` | Light | Dark |
| --- | --- | --- | --- |
| iPhone 17 | `fleet` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/7ac6c4c3e2e18efe1aba47ea5ff93120/agents-iphone-fleet-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/fa0e907e2349c0ab4412901e7c642451/agents-iphone-fleet-dark.png) |
| iPhone 17 | `fleet,detail` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/091a4eca6deb5220deefd0f91c4dd6fa/agents-iphone-fleet-detail-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/4fd81d06b6d0aabd7f01c888142b0c72/agents-iphone-fleet-detail-dark.png) |
| iPhone 17 | `fleet,add` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/aaee9d558b0e9239adc197d36b11c92c/agents-iphone-fleet-add-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/7a87c9c6f2e94a64bfbc2d5f0e15e764/agents-iphone-fleet-add-dark.png) |
| iPhone 17 | `fleet,form:remote,fleet-draft,save` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/a96448b1472b3779ed7907732067b7ca/agents-iphone-fleet-error-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/48c0e4c24686198c8c64bdc487471e1e/agents-iphone-fleet-error-dark.png) |
| iPad mini | `fleet,detail` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/a1600df4b660650e3370f9813afd4397/agents-ipad-mini-fleet-detail-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/baa9b0c990be209892ee06ef660d1ec0/agents-ipad-mini-fleet-detail-dark.png) |
| iPad Pro 13-inch | `fleet,detail` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/dd41abad3dfe9b44bfed7dde411fe1d1/agents-ipad-13-fleet-detail-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/0eef7a1310947a70828af7fdd1b9e127/agents-ipad-13-fleet-detail-dark.png) |
| iPad Pro 13-inch | `fleet,add` | [Light](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/8b4864f2bdf8a6c16b16c66b692fe188/agents-ipad-13-fleet-add-light.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/88/uploads/311d106501e268d67f66609cdbf60750/agents-ipad-13-fleet-add-dark.png) |

**Decisions needed (Fleet).**
- Should the Fleet detail repeat Edit Agent… on its card, or rely on ⓘ and the ••• menu?
- Should Container and Program appear disabled with reasons, as story 020 asks, or be hidden until available?
- The detail's title becomes the agent's name, unlike the full pilot's chat title. Confirm that.
- Should "Chat Isn't Available" name the operator action, or only the missing provider?

## Proposed story changes

These replace the criteria named, if the design is approved. The stories keep their approved text until then.

| Story | Approved criterion | Proposed |
| --- | --- | --- |
| [001](../stories/001-browse-agents-and-chats.md) | "its picture or its initials" | "its picture or its kind's symbol" |
| 001 | "The last row of the agent rows is Add Agent…." | "Add Agent (⌘N) is the + button at the bottom-trailing corner of the list, at every width." |
| 001 | "highlighted in the sidebar as a tint pill" | "highlighted as a filled pill where the sidebar sits beside the chat" |
| 001 | "From 700 points wide the sidebar and the chat sit side by side" | "Where the window is regular width the sidebar and the chat sit side by side" |
| [008](../stories/008-keep-or-discard-form-changes.md) | "an action sheet at narrow widths, a popover under Cancel at wide widths" | "in a dialog anchored to Cancel at every width, with Keep Editing shown as a button" |
| [009](../stories/009-start-a-chat.md) | "(the strip above the chat names the agent)" | "(the chat's title bar names the agent's kind and name under the title)" |
| [011](../stories/011-answer-a-permission-request.md) | First four criteria: the request in the transcript with one button per option; filled allowing options; "Choosing replaces that request's buttons" | Keep the title on the card. Show the command once, in the panel for the selected request and on the card otherwise. Offer Stop and every option in order. Next request changes selection without answering. Record each choice on its own card and restore the draft when none remain. |
| 011 | (none) | "Only the first option in agent order explicitly marked as allowing once is filled. An option that also decides later requests is never filled. When no option is marked allow-once, none is filled." |
| 011 | "A request stays until it is answered, however far the person scrolls" | "A request stays answerable until it is answered, however far the person scrolls" |

Index NFRs, if approved:
- **Responsive layout:** "Two columns from 700 points wide" becomes "two columns where the window is regular width".
- **Reading ground:** "The chat transcript and its composer sit on the primary (white) ground" becomes "The chat transcript sits on the primary (white) ground, and the composer floats over it as glass".

[Overview](003-liquid-glass.md) · [Design](003-liquid-glass-design.md) · [States](003-liquid-glass-states.md) · [Verification and review](003-liquid-glass-review.md)
