---
type: requirements-index
status: "DRAFT"
---

# Terminal product requirements

Terminal gives the person who owns a VOS host shells on that host, from any device that reaches it: several at once in one window, readable in light and dark, usable from a touch keyboard, and ended when nobody uses them.

## Objective

A working shell on the host within two seconds of opening Terminal, as many as the person needs (up to 8), without leaving shells behind.

## Stories

- [Open a shell](stories/001-open-a-shell.md)
- [Type and run commands](stories/002-type-and-run-commands.md)
- [Read the output](stories/003-read-the-output.md)
- [Follow the window size](stories/004-follow-the-window-size.md)
- [Know when the shell has ended](stories/005-know-when-the-shell-ended.md)
- [Recover from a failed start](stories/006-recover-from-a-failed-start.md)
- [Keep going through a dropped connection](stories/007-keep-going-through-a-dropped-connection.md)
- [Leave no shells behind](stories/008-leave-no-shells-behind.md)
- [Start fresh after a reload](stories/009-start-fresh-after-a-reload.md)
- [Copy and paste](stories/010-copy-and-paste.md)
- [Reach the keys a touch screen lacks](stories/011-reach-keys-a-touch-screen-lacks.md)
- [Make text follow the system Text Size](stories/012-text-follows-system-text-size.md)
- [Run several sessions](stories/013-run-several-sessions.md)
- [Check what I am running in](stories/014-check-what-i-am-running-in.md)
- [Keep heavy output from freezing the window](stories/015-keep-heavy-output-from-freezing-the-window.md)
- [Confirm before ending a running shell](stories/016-confirm-before-replacing-a-running-shell.md)
- [Confirm a multi-line paste](stories/017-confirm-a-multi-line-paste.md)
- [Let agents use the terminal](stories/018-agents-and-shells.md) (Won't have)
- [End a session I no longer need](stories/019-end-a-session.md)
- [Give a session the whole window](stories/020-give-a-session-the-whole-window.md)

## Designs

- [Terminal](designs/001-terminal.md)

## Decisions

- [Sessions are listed in one window, as Messages lists conversations](decisions/001-sessions-listed-in-one-window.md)
- [The output follows the appearance](decisions/002-output-follows-the-appearance.md)
- [The missing keys ride on the keyboard](decisions/003-missing-keys-ride-on-the-keyboard.md)
- [Status shows where the typing happens](decisions/004-status-shows-where-the-typing-happens.md)
- [No passing messages](decisions/005-no-passing-messages.md)
- [On iPad, two columns: the sessions and the session](decisions/006-ipad-two-columns.md)
- [Ending a running shell asks first](decisions/007-ending-a-running-shell-asks-first.md)
- [A session's title is cut in the middle, and centred on iPad too](decisions/008-titles-cut-in-the-middle.md)

## Non-functional requirements

- Works from 320 points wide to a full iPad or desktop window, on iPhone and iPad, portrait and landscape, with nothing cut off.
- Light and dark follow the system while Terminal is open, without a reload; text meets 4.5:1 and graphics 3:1 in both.
- A typed character appears in the output within 150 ms on a healthy connection to the host.
- Every action other than typing can be reached by touch, by a hardware keyboard and by VoiceOver; touch targets are at least 44 points.
- Text follows the system Text Size (story 012).
- Nothing loads from another origin; Terminal ships everything it draws.

## Assumptions

- The host runs the `portable_pty` provider; the shell and its folder are fixed by the host, not chosen in Terminal.
- One person uses a host; the 8-session limit is per host.

## Out of scope

- Choosing a shell, a folder, a host or a font; themes; split panes; saved sessions that survive closing Terminal; agents driving shells (story 018).

## Open questions

- Should sessions survive a reload or an iPhone evicting the installed app from memory, within the host's 3-minute limit? Story 009 says no today.
- The product owner's yes on decisions 001 (several sessions in one window) and 002 (output follows the appearance), with the NEOC-580 review packet.

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- [NEOC-580 NeoCloud app migration](https://flying-dice.atlassian.net/browse/NEOC-580)
