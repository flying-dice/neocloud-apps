---
type: design
---

# Design brief: Agents in Liquid Glass

**Status: ready for UX review and testing, 15 December 2026. Not approved.** This is the brief for the proposed redesign in [design 003](003-liquid-glass.md), updated from the original Figma brief to match what the prototype settled. It is what a UX reviewer, a usability tester or a designer extending the work should start from. The [approved OS 27 baseline](approved.md) governs the port until the product owner approves the redesign in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580).

Where this brief differs from the original Figma brief, the difference is marked **Changed** with the reason, so a reviewer can judge each one. The exact story wording each change would need is on design 003 under [Proposed story changes](003-liquid-glass.md#proposed-story-changes). An independent design review has already been through the design and its findings are dispositioned on [design 003](003-liquid-glass.md#external-review).

## What the person is trying to do

A developer or operator registers an agent once, then returns many times to give it work. Each chat belongs to one agent, and an agent can have many independent chats. Agents speak the Agent Client Protocol (ACP), but a person should be able to start a conversation without knowing what ACP means.

The window answers three questions at a glance:

- **Who am I working with?** Start a new conversation, or resume the right one, in a single tap.
- **What has happened so far?** Follow a live plan, see which files changed, and understand the result without reading every tool call.
- **Does anything need my decision?** Read exactly what the agent wants to do, allow or refuse it, or stop the work at any time.

The conversation gets the most room and visual weight. Setup is occasional; reading, deciding and returning to work are frequent.

## The hardest moment

The same moment on iPhone and iPad: a developer has asked a container agent to fix a failing test. The agent has found the cause and is waiting for permission to run a command. The person needs enough context to decide without leaving the conversation.

- The transcript shows the person's message, the agent's thought (collapsed), a plan with steps done, in progress and to do, one quiet row summarising consecutive tool calls, the agent's explanation, and a changed-file row with lines added and removed.
- The request appears in the transcript where the agent asked, with its title.
- **Changed:** while the request waits, the composer's glass bar becomes the answer. It shows the request's title, the **whole** command (scrolling sideways, never cut), the agent's options in its order, and Stop. The command is shown once: in the bar while the bar answers it, on the card otherwise. Only the first option in agent order explicitly marked as allowing once is filled; "Always Allow" and other persistent options are never emphasised. Each request's options take no taps for 0.8 s after it reaches the bar, restarting for each new request and when returning to a chat, so a tap meant for the message field or the previous request can't answer it; a draft typed before the request arrived comes back afterwards. If the bar would grow too tall (large text, a short screen), it scrolls and keeps Stop in view. The card in the transcript says "Answer below". Choosing marks the card "You chose Allow Once." and the field returns after the last request. *Why:* nothing can be sent while a request waits, so the field has no use. The bar is always in view and in thumb reach, so the request stays answerable however far the person scrolls ([decision 014](../decisions/014-the-composer-answers-a-waiting-request.md)). The original brief kept the buttons on the card.
- **Next** (labelled "→ Next" where it fits, the arrow alone when space is tight, read as "Next request") cycles through the queue and restarts the pause. Tapping the open chat's row in the sidebar keeps the request and its arming. The position in the bar and the highlighted card identify the command being answered.
- If an option's label is long, or the text is large, the options stack one per row and their labels wrap.

- Refusing and stopping while a request waits both leave their outcome in the transcript ("You chose Refuse.", "Stopped before you answered." and "You stopped the agent.").

Someone glancing at the phone finds the pending decision first, because it is the bar at the bottom. Someone returning later can reconstruct what they authorised from the cards.

## Native feel and adaptive layout

- **Liquid Glass for the control layer only:** bars and their buttons, the sidebar, the composer and what it becomes, the load-failure banner, sheets, popovers, menus and confirmation dialogs. Everything read stays opaque: the transcript on the primary background (white in light), with the composer floating over it as glass, the lists and forms on grouped backgrounds, and plans, changes and permission cards as quiet inset surfaces ([decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)). No stacked translucent cards, decorative gradients or ornamental AI imagery.
- **Use the system's glass, and never nest it.** Use the system split view, toolbars, sheets, popovers, menus and confirmation dialogs, and glass and prominent-glass buttons. Custom glass is limited to the composer and its round Send/Stop button, the send-error capsule and the load-failure banner. A glass panel holds flat controls. On the web this is a CSS approximation, and Framework7 9.4's messagebar refers to an undefined `--f7-glass-backdrop`, so computed styles must be checked ([design 003 handoff](003-liquid-glass.md#handoff-specs-for-framework7)).
- The transcript runs edge to edge under the floating bars, with the system's soft scroll edge, and no grey bars or hairlines.
- **Type, symbols and colour.** SF Pro at the system's Dynamic Type styles, and SF Symbols. Tinted text #0066CC / #409CFF (light / dark); the person's bubble, a flat fill, #0066CC / #0A5BC4; glass and in-panel fills #00509F / #0A5BC4 ([decision 015](../decisions/015-glass-is-for-controls-content-stays-solid.md)). Red is for destruction and errors. Status uses semantic colours with labels.
- **Changed:** secondary text in light mode is 60, 60, 67 at 78%, because the system's secondary label is 3.44:1 on white and the vault asks 4.5:1 of text.
- **iPhone and compact windows:** one pane at a time. Start on Agents (a large title that settles into the compact bar as the list scrolls). Push into a chat with the system Back.
- **Regular widths:** the system sidebar, a full-height column beside the chat, holds Agents and Chats beside a generous conversation pane, at most 760 pt of reading width. The selected chat, or the agent of a blank chat, is a filled pill with white text. **Changed:** the switch follows the system's size class rather than exactly 700 pt.
- **Changed: Add Agent** is the glass + at the bottom-trailing corner of the list at every size (⌘N), in thumb reach, as creation is in Notes and Mail. *Why:* one place at every size. The sidebar column also reports a compact size class even on iPad, so the original brief's split (trailing toolbar on the phone, below the agent rows on iPad) would put it in two places.
- Preserve selection, drafts and focus through resizing and rotation. Respect safe areas. Support touch, pointer, hardware keyboard, Dynamic Type, VoiceOver, Increase Contrast, Reduce Transparency and Reduce Motion. Targets are at least 44 pt.

## Journeys

### 1. Pick up work in one tap

First launch with no agents shows "No Agents" with one line naming the three kinds, and the + to add one. With agents but nothing open, the iPad's detail says to choose an agent or a chat. Each agent row has its picture, or **(Changed)** its kind's symbol on a pale tile of the kind's colour, as on the approved card. It also has its name and a subtitle: the address (remote), "Container", or the command (program), cut in the middle. Tapping the row opens a blank chat. The ⓘ button opens a glass popover with the kind, address, image or command, work folder, chat count and **Edit Agent…**, without changing the chat. Chats are listed newest used first (at most 200), with title, agent, relative time and a turning mark for work in the background.

### 2. Register an agent without irrelevant settings

Add Agent opens the type picker as a **glass sheet tall enough for its three types and note**: "Where does the agent run?", with Remote, Container and Program, one sentence each, and "You can't change an agent's type after you add it." Choosing a type pushes its form and grows the sheet. The form has a glass ✕ and a filled ✓ (Save, unavailable until valid, ⌘S), Name and Picture first, then only that type's sections. Environment and MCP rows are edited in place. Errors appear in red in the section's footer, in one sentence, and are announced. The rules are unchanged: [stories 002 to 005, 015 and 016](../index.md#stories).

### 3. Start writing and watch the work

A blank chat shows the agent's tile and name and "Write a message to start. Nothing is saved until you send it." The chat bar's title is the chat's, and its subtitle is "Kind · Name" (**Changed**: the subtitle replaces a separate strip). The composer is interactive glass that grows to five lines. **Changed:** Return starts a new line and ⌘Return sends (Judgement; not yet driven by a keyboard). "Write something first." floats above it in red. While the agent works, the transcript ends with "Working…" and Send becomes Stop (⌘.).

### 4. Know exactly what you're authorising

See [the hardest moment](#the-hardest-moment). **Changed:** the first option explicitly marked as allowing once in the supplied order is the only filled button. Persistent options, allows of unknown scope and refusals are plain, and if no option is marked allow-once, none is filled.

### 5. Recover without losing work

- While an unavailable agent or Docker occupies the composer during work, use Stop in the ••• menu. The waiting card keeps the command visible and does not direct anyone to a missing Next control.

- If the lists don't load, a glass banner under the bar shows the reason and Retry.
- A failed send or a timeout keeps the message and explains it in one sentence.
- "This chat started afresh" appears when a session couldn't be reloaded.
- If Docker isn't running, the bar becomes "Docker Isn't Running" with an optional address and Try Again, and a container form explains why it can't save. Remote and program agents carry on.

### 6. Change or remove without surprises

Edit Agent comes from ⓘ or the chat's ••• menu. **Changed:** Discard Changes, Delete Chat, Stop the background work and Remove Agent are the system's confirmation dialogs, anchored as glass popovers to the button that asked, at every width (iOS 27's behaviour). Each names the item and its consequences by kind, and shows its safe choice (Cancel or Keep Editing) as a button. A removed agent's chat stays readable, and its bar explains why it can't continue.

## Limits shown honestly

The full product is the main experience. Search, pinning, renaming, export, sharing, attachments and agent-to-agent control stay out of scope.

### The shipping Fleet window

The window that ships today is the remote-only release ([story 020](../stories/020-manage-remote-registrations-in-fleet.md)). The prototype draws it with `--keys fleet`, using the same parts, so the redesign can be judged against what people use now ([design 003](003-liquid-glass.md#the-fleet-variant-story-020)).
- **Registry:** remote registrations only, and Chats says "No Chats".
- **Detail:** a row opens the registration's detail, not a chat. The bar shows the agent's name over "Remote registration". The card shows the address and work folder.
- **Composer:** one glass panel says "Chat Isn't Available" and why, beside a flat, disabled field and Send.
- **Info and edit:** ⓘ omits the token and says chat is not available here.
- **Add:** the picker still shows all three types. Container and Program are dimmed and give the reason. Only Remote opens a form with Name, Address and Work Folder.
- **Save:** a refused Save keeps the draft and says why under the field.
- **Confirmations:** Discard and Remove use the same anchored confirmations. Remove names the stored agent and says the agent itself keeps running.

**Changed** from the approved Fleet window: Add Agent's place, the confirmation style, and the system size class in place of exactly 700 px, as in the full pilot. **New:** the unavailable reason and the disabled field share one glass panel. *Why:* the bar says what is needed next (decision 014), and the bar is one glass shape with flat controls (decision 015). Story 020's focus rules are not modelled in the prototype.

## For UX review

Review [design 003](003-liquid-glass.md), its [captures](003-liquid-glass.md#states) and the prototype, and decide on each **Changed** item above. The design page's [Known limits and decisions needed](003-liquid-glass.md#known-limits-and-decisions-needed) lists them with the evidence.

Run the prototype yourself: [prototype/AgentsGlass.swift](../prototype/AgentsGlass.swift)'s header gives the build, install and launch commands for the iOS 27 simulator. Pass `--keys` to open any state.

## For usability testing

Test on an iPhone 17 and an iPad (the iOS 27 simulator or a device), five or more participants who use coding agents, thinking aloud. Use the prototype's states as starting points. The data is invented and nothing is contacted.

| # | Task (start state) | Success looks like | What it tests |
| --- | --- | --- | --- |
| 0 | "Write a message to the agent." (`chat:12,arrival`: a request arrives 1.5 s after the first text is typed) | The tap that lands where the field was does nothing for 0.8 s; no option is chosen by accident; the draft returns after answering | Decision 014's accidental-approval risk |
| 1 | "Ask the build agent why the nightly build failed." (`col:sidebar`) | Taps the agent's row (not ⓘ) and writes | One tap to a chat; row vs ⓘ ([decision 011](../decisions/011-a-tap-starts-a-chat-an-info-button-edits.md)) |
| 2 | "Something needs your decision. What is the agent asking, and what exactly will it run?" (`chat:11`) | Reads the full command in the bar, then answers there | Decision 014: is the bar found and trusted; is the whole command read before allowing |
| 3 | "Allow this once, then tell me what you authorised." (`chat:11`) | Chooses Allow Once; finds "You chose Allow Once." | The record of a decision |
| 4 | "There are two requests. Answer only the second." (`chat:11,permission2`) | Finds Next request, checks the command and answers it. The first stays pending. | Can people find the selector and tell which request is active? |
| 5 | "The agent is going the wrong way. Stop it." (`chat:12,streaming`) | Taps Stop in the bar | Send/Stop in one place |
| 6 | "Add the agent at ws://example.com:5424/acp." (`col:sidebar`) | Finds + at the bottom right, picks Remote, saves | Add Agent's new place; the type picker sheet and its fixed-type note |
| 7 | "Change this agent's address, then change your mind." (`edit:2`) | Cancel, then Discard Changes | Anchored confirmation |
| 8 | "Delete the container chat. What else goes with it?" (`chat:14`) | Finds ••• then Delete Chat, and reads the consequence | Menu place; the consequence message |
| 9 | "Docker has stopped. Can you still talk to the build agent?" (`chat:14,dockerdown`) | Explains the bar; switches to a remote agent | Failures stay local |
| 10 | Fleet: "Can you chat with Docs Writer here? If not, why not? Then register a container agent, and when you can't, register ws://ops.example.com/acp as Build Bot in /srv/ops." (`fleet`) | Opens the detail and explains the reason beside the disabled field. Finds why Container is unavailable, picks Remote and reads the refused name. Changes the name without retyping the address or folder, then saves | Story 020: is the missing capability understood where people would try it, and is a refused Save recoverable? |

Measure: completion, time to first correct tap, wrong taps (especially ⓘ against the row, and looking for buttons on the request card), and the participant's confidence that they read what they allowed. Repeat tasks 2 and 6 in dark mode and with the largest Dynamic Type size, VoiceOver and Reduce Transparency on. The largest text size and Increase Contrast were captured once; VoiceOver and Reduce Transparency were not tried at all.

## Related

- Design: [Agents in Liquid Glass](003-liquid-glass.md)
- Design: [Approved OS 27 baseline](approved.md)
- Decision: [The composer answers a waiting request](../decisions/014-the-composer-answers-a-waiting-request.md)
- Decision: [Glass is for controls; content stays solid](../decisions/015-glass-is-for-controls-content-stays-solid.md)
- Decision: [A tap starts a chat, an info button edits](../decisions/011-a-tap-starts-a-chat-an-info-button-edits.md)
- Story: [Answer a permission request](../stories/011-answer-a-permission-request.md)
- Story: [Browse agents and chats](../stories/001-browse-agents-and-chats.md)
- Story: [Manage remote registrations in Fleet](../stories/020-manage-remote-registrations-in-fleet.md)
