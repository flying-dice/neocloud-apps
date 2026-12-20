---
type: requirements-index
status: "DRAFT"
---

# Processes product requirements

Processes shows the programs running on the machine behind a NeoCloud node, how much processor and memory each uses, and
how busy the machine is, and lets a person end a program safely. It is for the person who runs the node and wants to
know why it is slow or to stop a program that has hung.

## Objective

A person can tell in a few seconds what is keeping the machine busy, and end the one program they mean to, never
another.

## Stories

- [See what is running](stories/001-see-whats-running.md)
- [Find a process](stories/002-find-a-process.md)
- [Sort the programs](stories/003-sort-the-list.md)
- [Choose how often to refresh](stories/004-choose-how-often-to-refresh.md)
- [Inspect a process](stories/005-inspect-a-process.md)
- [Follow a program's parent and children](stories/006-follow-parent-and-children.md)
- [Ask a program to quit](stories/007-ask-a-program-to-quit.md)
- [Force a program to stop](stories/008-force-a-program-to-stop.md)
- [End only the program I chose](stories/009-end-only-the-program-you-chose.md)
- [Understand why a program can't be ended](stories/010-understand-why-a-program-cannot-be-ended.md)
- [See how busy the machine is](stories/011-see-how-busy-the-machine-is.md)
- [See each part of the machine](stories/012-see-each-part-of-the-machine.md)
- [Keep working when a reading fails](stories/013-keep-working-when-a-reading-fails.md)
- [Use any size of window](stories/014-use-a-narrow-window.md)
- [Keep Processes out of the agent tool catalog](stories/015-agents-cannot-end-programs.md) (Won't have)
- [Remember my view settings](stories/016-remember-my-view-settings.md) (Won't have)
- [Work within what the node reports](stories/017-inspect-a-scoped-neocloud-node.md)

## Designs

- [Processes](designs/001-processes.md)

## Decisions

- [Designed after iOS 18 Contacts and Reminders, laid out as iPadOS Notes](decisions/001-nearest-ios-app.md)
- [View settings belong to the window](decisions/002-view-settings-belong-to-the-window.md)
- [End only the exact program chosen](decisions/003-end-the-exact-program.md)
- [No agent operations](decisions/004-no-agent-operations.md)
- [Following a parent or child opens it in place](decisions/005-following-opens-in-place.md)
- [How readings refresh](decisions/006-how-readings-refresh.md)
- [The endings come last](decisions/007-endings-come-last.md)
- [This Machine is a place](decisions/008-this-machine-is-a-place.md)
- [The order and the refresh rate are submenus of ⋯](decisions/009-view-choices-are-submenus.md)

## Non-functional requirements

- **Responsive:** a reading appears within about a second of being asked for on a node that answers; choosing a
  program, an order or a part answers within about a third of a second, without waiting for the node.
- **Sizes:** every story works on an iPhone 16 Pro in portrait (402 by 874 points), on an iPad (7th generation) in
  portrait and landscape, and in a window 360 by 420 points; nothing is cut off or overlaps.
- **Light and dark:** both, following the system live; text meets 4.5:1 contrast and graphics 3:1 in both.
- **Accessible:** every control can be reached and used with a keyboard and with VoiceOver, with a name that says what
  it does; targets are at least 44 points.
- **Offline:** when the node can't be reached, the last good reading stays and the person is told; nothing is ended
  while the readings are stale.
- **Honest readings:** a reading the node doesn't supply is said to be unavailable, never shown as zero.

## Assumptions

- The node reports programs and the machine as the operating system sees them, scoped by the operator; it decides which
  programs may be ended.
- Processor use and rates are measured between two readings, so the first reading has none.

## Out of scope

- Changing a program's priority, suspending and resuming it, or sending other signals.
- History and charts of load over time.
- Remembering settings between windows (decision 002).
- Agent operations (decision 004).

## Open questions

- Whether the endings should move nearer the top on iPhone (decision 007) if people find them too far down: iPhone
  Storage, which puts them first, can't be checked on the simulator.
- Whether the search field should sit where the shell puts it or close under the bar, as Chats' and Assistants'
  prototypes have it (the style guide's own open question); this prototype follows Chats.

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- House style: `packages/shell/STYLE-GUIDE.md`
