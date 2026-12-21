---
type: design
---

# Terminal

The design for every Terminal screen on iPhone and iPad, in light and dark: the sessions, a session, its states, Session Info and the two questions it asks.

## How it was designed

Designed in the SwiftUI prototype (`requirements/prototype/`, iOS and iPadOS 18.6), from the stories, the index and the house style guide (`packages/shell/STYLE-GUIDE.md`), without reading the web UI or the backend. Every image here is captured from the prototype on the iPhone 16 Pro and iPad (7th generation) simulators (iOS 18.6); the dark baselines and their element frames are in `prototype/spec/<device>/` (`bun run spec:extract`), the light and dark sets in `prototype/screens/`. Evidence is labelled **Measured** (the simulator or a script showed it), **Reviewed** (an independent reviewer found or confirmed it) or **Judgement** (reasoned, untested).

## Discover

- **Who:** the person who owns the host, at a keyboard or on a touch screen, running builds, reading logs, editing files, and the shells they leave behind.
- **Context:** an installed web app, so one window on iPhone and usually one on iPad; touch keyboards that lack Esc, Tab, Ctrl and arrows; light and dark; portrait and landscape; connections that drop.
- **Nearest iOS 18 app: Messages.** A list of conversations, each a running transcript the person types into at the bottom, with the newest at the end. A session is a conversation with a shell. **Measured:** on the 18.6 simulator Messages lists conversations in a plain list, each row a picture, a name and a date with a grey second line, and its trailing swipe shows Mute and Delete as 74-point buttons (`messages-swipe` capture, scratch). Reminders shows the second fact this design rests on: while a new reminder is typed, its tools (date and time, location, flag, photo) sit in a bar on top of the touch keyboard (**Measured**, `reminders-new` capture).
- **Patterns:** Patterns/Lists (the sessions), Patterns/Detail (a session), Patterns/Modals (Session Info, the alerts), Patterns/iPad split view, Patterns/Search and empty states (No Sessions, No Session Open, Couldn't Start the Shell).

## Define

Principles:

1. The output is the page: nothing covers it, dims it or recolours it (story 003).
2. A shell is one step away: opening Terminal, or New Session, lands in a shell ready to type (stories 001, 013).
3. Say why where it happens: status sits where the typing happens, in the host's words, with the one next step (stories 005–008).
4. Several shells, one window: every session in reach, with what it last printed (story 013).
5. Nothing ends by accident: ending a running shell asks, and the safe answer is the default (story 016).

| Criterion | Target | Result |
| --- | --- | --- |
| Output text contrast, both appearances | 4.5:1 | 21:1 light and dark (**Measured**, label on white and black) |
| Each of the 16 colours against its ground | 3:1 | 4.40:1 lowest (bright green, light); 6.44:1 lowest in dark (**Measured**, script) |
| Status sentence on the strip | 4.5:1 | 19.95:1 light, 17.01:1 dark (**Measured**) |
| Targets | 44 pt | Bar items 44 high; swipe action 74 × 70; Scroll to Latest 44 × 44; keyboard keys 38–70 wide × 28–32 high inside the 44-point keyboard bar (**Measured**, spec frames) |
| Missing keys fit at 320 pt | 7 keys, no scrolling | 7 keys across 386 pt on iPhone with room between each; at 320 pt each key keeps at least its 38-point width (**Judgement**, not run at 320) |
| Size the shell is told | columns × rows that fit | 49 × 38 iPhone portrait (**Measured**, selftest), 60 × 55 iPad portrait list beside (**Measured**, Session Info) |
| Story rules | all pass | 23 of 23 `-selftest` checks pass (**Measured**) |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| Several sessions | One per window (reasoned); tabs (reasoned); a Messages list (built) | The list ([decision 001](../decisions/001-sessions-listed-in-one-window.md)) |
| Output ground | Black always (earlier design, reasoned); the page's ground (built) | Follows the appearance ([decision 002](../decisions/002-output-follows-the-appearance.md)) |
| Missing keys | A bar at the bottom always (earlier, reasoned); on the keyboard (built) | On the keyboard ([decision 003](../decisions/003-missing-keys-ride-on-the-keyboard.md)) |
| Status | Banner under the bar; a line in the output; an alert; a strip where typing happens (built) | The strip, and an empty page for a failed start ([decision 004](../decisions/004-status-shows-where-the-typing-happens.md)) |
| "Copied" | A passing message (earlier); nothing (built) | Nothing: rule 18 ([decision 005](../decisions/005-no-passing-messages.md)) |
| iPad | Three columns (reasoned); two, as Chats at rest (built) | Two ([decision 006](../decisions/006-ipad-two-columns.md)) |
| Asking before ending | Before New Session (earlier); before ending a running shell (built) | Before ending ([decision 007](../decisions/007-ending-a-running-shell-asks-first.md)) |
| Back to the newest line | Status-bar tap (iOS scrolls to the top, not the end); a round button at the bottom trailing corner while scrolled back (built) | The button: iOS 18 has no "scroll to end" control, so this is **Judgement** |
| Back button | Titled (iOS shortens a long title to "Back"); a chevron alone, as Messages (built) | The chevron, labelled "Sessions" for VoiceOver |
| Long titles | Cut at the end, iOS's own (`neocloud@vos-dev:...` hides the folder); cut in the middle, as Files (built) | The middle, so the folder stays, in the list and the bar ([decision 008](../decisions/008-titles-cut-in-the-middle.md)) |
| Title on iPad | Leading, the editor role's (earlier); centred, as Chats (built) | Centred (rule 1): the editor role on iPhone only ([decision 008](../decisions/008-titles-cut-in-the-middle.md)) |
| Row of an ended session | Last line (as a running one); its status word (built) with a grey picture | The status word: the colour is never the only sign (story 005) |

## The design

<img src="../prototype/screens/iphone-session.png" width="200" alt="A session on iPhone, light: the bar with the shell's title, the output from the top, the cursor after the prompt">
<img src="../prototype/screens/iphone-list.png" width="200" alt="The sessions on iPhone: three rows, the third ended">
<img src="../prototype/screens/iphone-typing-dark.png" width="200" alt="A new session with the keyboard up and esc, tab, ctrl and four arrows on it, dark">
<img src="../prototype/screens/iphone-exited.png" width="200" alt="An exited session: the output kept, and the strip saying The shell exited with Restart">

<img src="../prototype/screens/iphone-away-dark.png" width="200" alt="Connection away: a spinner and the sentence in the strip, dark">
<img src="../prototype/screens/iphone-failed.png" width="200" alt="Couldn't Start the Shell, with the host's sentence and Try Again">
<img src="../prototype/screens/iphone-info.png" width="200" alt="Session Info: shell, folder, type, size, scrollback and status">
<img src="../prototype/screens/iphone-paste.png" width="200" alt="Paste 3 lines? alert">

<img src="../prototype/screens/ipad-session.png" width="420" alt="iPad: the sessions beside the open session, expand button and New Session in the session's bar">
<img src="../prototype/screens/ipad-expanded-dark.png" width="420" alt="iPad: the session fills the window, dark">

**Never changes:** the house bar (rule 1) with the session's title, small and centred on iPhone and iPad, cut in the middle when it doesn't fit (decision 008); ⋯ as the session's only bar item on iPhone; the output from the top of the page, monospaced, at the system's footnote size (13 pt on 18-point lines at the default Text Size, scaling with it); the cursor a steady block.

**Per screen:**

| Screen (spec id) | What it shows | Stories |
| --- | --- | --- |
| `session` | The output, the cursor at the prompt. Bar: back (Sessions), title, ⋯ (Copy, Paste, Session Info, End Session). iPad adds the expand button at the leading edge and New Session (+) outermost | 002, 003, 004 |
| `list` | Sessions, a plain list: picture (blue while live, grey once ended), title (cut in the middle, decision 008) and time, then the last line printed (monospaced) or the status word. + New Session top right (iPhone) | 005, 013 |
| `fresh` | A new session, keyboard up, esc, tab, ctrl and the four arrows on top of it (rule 16: new things open ready) | 001, 011, 013 |
| `starting` | Strip: spinner, "Starting the shell…" | 001 |
| `away` | Strip: spinner, "The host isn't answering. What you type is sent when the connection is back." No button | 007 |
| `exited`, `ended` | Output kept, no cursor; strip with the sentence and Restart | 005, 008 |
| `failed` | Empty page: "Couldn't Start the Shell", the host's sentence, Try Again | 006 |
| `info` | Session Info sheet: Shell, Started In, Terminal Type; Size, Scrollback, Status; footer "Closing Terminal ends its sessions."; Done | 014 |
| `more-menu` | ⋯: Copy (off until something is selected), Paste (off unless the shell runs), Session Info, End Session in red | 010, 014, 019 |
| `end-alert` | "End this session?" "The shell and whatever it is running will stop." Cancel (default), End Session (red) | 016, 019 |
| `paste-alert` | "Paste 3 lines?" "The shell runs each line as soon as it arrives." Cancel, Paste | 017 |
| `scrolled` | Scrolled back: new output doesn't move it; a round ↓ "Scroll to Latest" button bottom trailing | 003 |
| `swipe` | A row's trailing swipe: End (red) | 019 |
| `empty` | iPhone: "No Sessions", + in the bar. iPad: the list empty and "No Session Open" with + top right | 019 |

**iPhone:** one stack, the sessions behind the session's back button; Terminal opens in a session. **iPad:** two columns (decision 006), the list 280–360 points wide beside the session; the expand button gives the session the whole window (`ipad-expanded`). **Smallest size:** 320 points wide (index).

## Verify

| Check | How | Result |
| --- | --- | --- |
| Story rules | `-selftest` on the iPhone simulator | 28 PASS, 0 FAIL (**Measured**) |
| Every spec screen opens | `bun run spec:extract` on iPhone 16 Pro and iPad (7th generation) | 15 screens each, no problems reported (**Measured**) |
| Light and dark | Captures of 11 iPhone and 6 iPad states in both | All drawn, no blank or clipped screen after a retake of one first-launch shot (**Measured**, looked at each) |
| Typing | Hardware keys and the touch keyboard: characters echo on the prompt line, Return gives a new prompt | Works on the touch keyboard (**Measured**); hardware keyboard and its shortcuts not driven (**Judgement**) |
| Story 004 size | Session Info after layout | 49 × 38 iPhone portrait, 60 × 55 iPad (**Measured**) |
| Not tested | Landscape, Dynamic Type sizes other than default, VoiceOver end to end, a 320-point window, hardware keyboard, the alerts' Return default | Open |

## Independent review

A senior UX designer reviewed the vault, the prototype and its captures against the style guide and Chats.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| Major: on iPad the session's title sat at the leading edge (rule 1; Chats centres it) | `ipad-expanded`: the title started at x 127; `session`: x 765–1210 px in a column centred at 1130 px | Fixed: the editor role on iPhone only. Title now x 453.5–676.5 pt in the column 320–810, centred at 565 (decision 008) |
| Major: the iPad list cut titles at the end, hiding the folder that tells two running sessions apart (story 013, rule 11) | `list`: `neocloud@vos-dev:...` and `neocloud@vos-dev: /...` | Fixed: titles cut in the middle in the list and the bar (`neocloud…ev: ~/notes`, `neocloud…dev: /var/log`), the time at its own width (decision 008) |
| Major: on iPhone the list drew the first row's top separator flush under the bar, so the bar ended in a hairline (rule 2; Messages and Mail hide it) | `list`, `swipe`, `iphone-list`, `iphone-list-dark`: a 1-px line at y 301 px from x 212 px, (50,50,53) in dark | Fixed: the first row hides its top separator. Row 301 at x 600 now (0,0,0) dark and (255,255,255) light, the page itself; the bar ends at 300 (**Measured**) |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| App frame, iPhone stack | `nc-app`, `nc-stack` | Patterns/Detail | 1, 2, 5, 8, 13, 14, 15 |
| iPad columns | kit `nc-split-view-controller`, two columns (sessions, session), `compact` on iPhone | Patterns/iPad split view | 19 (without places), 20 |
| Sessions list | `nc-screen ground="plain"`, `nc-list` plain, no separator above the first row (rule 2), rows app-local (picture tile, title + time, monospaced second line): the shell's `nc-message-row` is Mail's | Patterns/Lists | 10, 11 |
| New Session | `nc-bar-item` (+), list's bar on iPhone, session's bar (outermost) on iPad, also on "No Session Open" | — | 4, 20 |
| Session bar | `nc-bar-item` ⋯ menu (kit menu), expand button leading on iPad; the title centred and cut in the middle (app-local until the shell's title can: decision 008) | Patterns/Menus | 4, 19 |
| Output | `@xterm/xterm` in an `nc-screen`; theme from the prototype's `Palette` (light and dark), cursor block steady, 13 px on 18 px lines scaled by the root text size; output from the top | — | 8, 9, 15 |
| Missing keys | an app-local bar above the touch keyboard (visualViewport), shown while the terminal has focus on a touch device | — | 17 |
| Status strip | app-local, `--nc-bar-background`, a hairline on top, kit button (bordered) | — | 18 |
| Failed start, empties | kit `nc-content-unavailable-view` | Patterns/Search and empty states | — |
| Session Info | kit `nc-sheet`, `nc-list` insetGrouped with value rows, Done | Patterns/Modals | 10 |
| Alerts | kit `nc-alert-controller` (alert style), Cancel preferred | Patterns/Modals | 18 |
| Swipe to end | the shell's row swipe action if it has one, else app-local; long press gives End Session too | Patterns/Row actions | — |

Keyboard: Command-N New Session, Command-W End Session, Command-I Session Info, Command-C and Command-V; Tab goes to the shell while it runs. Assistive technology: the output is one element, "Terminal output", whose value is its last lines; the back button is named "Sessions"; Ctrl reports selected while it waits.

The web checks names `testid`s in `spec/screens.json`: `back`, `terminal`, `more`, `session-<id>`, and `?scenario=` values mirroring the launch arguments (`sample`, `fresh`, `none`, with `session`, `state` and `paste`).

## Known limits and decisions needed

- **Product owner:** decision 001 (several sessions per window, as Messages) changes the scope of story 013 and adds stories 019 and 020; decision 002 drops the always-black canvas. Both need the owner's yes in the NEOC-580 packet.
- The list's grey second line is the system's secondary label colour, about 3.4:1 on white: iOS's own choice, below 4.5:1 for that line.
- Selecting output on a touch screen in the web terminal is the build's open problem; the prototype uses the system's text selection.
- The back to newest button is not from iOS 18 (Judgement).
- The untested items under Verify.

## Related

- Story: [Open a shell](../stories/001-open-a-shell.md)
- Story: [Type and run commands](../stories/002-type-and-run-commands.md)
- Story: [Read the output](../stories/003-read-the-output.md)
- Story: [Follow the window size](../stories/004-follow-the-window-size.md)
- Story: [Know when the shell has ended](../stories/005-know-when-the-shell-ended.md)
- Story: [Recover from a failed start](../stories/006-recover-from-a-failed-start.md)
- Story: [Keep going through a dropped connection](../stories/007-keep-going-through-a-dropped-connection.md)
- Story: [Leave no shells behind](../stories/008-leave-no-shells-behind.md)
- Story: [Copy and paste](../stories/010-copy-and-paste.md)
- Story: [Reach the keys a touch screen lacks](../stories/011-reach-keys-a-touch-screen-lacks.md)
- Story: [Run several sessions](../stories/013-run-several-sessions.md)
- Story: [Check what I am running in](../stories/014-check-what-i-am-running-in.md)
- Story: [Confirm before ending a running shell](../stories/016-confirm-before-replacing-a-running-shell.md)
- Story: [Confirm a multi-line paste](../stories/017-confirm-a-multi-line-paste.md)
- Story: [End a session I no longer need](../stories/019-end-a-session.md)
- Story: [Give a session the whole window](../stories/020-give-a-session-the-whole-window.md)
- Decision: [Sessions are listed in one window](../decisions/001-sessions-listed-in-one-window.md)
- Decision: [The output follows the appearance](../decisions/002-output-follows-the-appearance.md)
- Decision: [The missing keys ride on the keyboard](../decisions/003-missing-keys-ride-on-the-keyboard.md)
- Decision: [Status shows where the typing happens](../decisions/004-status-shows-where-the-typing-happens.md)
- Decision: [No passing messages](../decisions/005-no-passing-messages.md)
- Decision: [On iPad, two columns](../decisions/006-ipad-two-columns.md)
- Decision: [Ending a running shell asks first](../decisions/007-ending-a-running-shell-asks-first.md)
