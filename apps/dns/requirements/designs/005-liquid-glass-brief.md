---
type: ux-brief
status: "PROPOSED"
---

# DNS #4 UX brief

This brief is for task-based sessions with at least five people who run a home or lab network. It accompanies the [Liquid Glass whole-window study](004-liquid-glass.md). No sessions have been run. Record the outcomes separately from the [technical results](006-liquid-glass-evidence.md).

**Setup.** Use the default fixture with `-latency 1`. Use the iPhone first, then repeat on the iPad. Do not explain glass, Undo or settings drafts.

| # | Prompt | Observable success |
| --- | --- | --- |
| 1 | "Which addresses are saved for plex.home?" | The participant reports all three (192.168.1.20, .21, fd00::20) within 30 s and keeps plex-transcoder.home apart. |
| 2 | "Which of these are saved, and is anything answering right now?" | The participant separates saved names and settings from the service, which is not available on this host. They do not read a save result as service status. |
| 3 | "Add plex.home at fd00::20." Then ask "Fix it so it's fd00::21." | The participant reads the duplicate message, changes only the address without retyping the name, and lands on the new record. |
| 4 | "Start adding tv.home, then change your mind." | The participant finds Cancel and chooses Discard or Keep Editing deliberately. Nothing is saved. |
| 5 | "Keep the new IPv6 address for plex.home and remove the old one. Now bring the old one back." | The participant names fd00::20 (keeping the new fd00::21), deletes only that address and restores it with Undo within 8 s. The restored record opens again. Relaunch with `-deleteMode confirm`, redo task 3 so fd00::21 exists again, then repeat this task and ask them to stop before removing the old address. Check they cancel and both remain saved. |
| 6 | "Change the port to 5353 and the upstream servers to 8.8.8.8. Actually keep the old upstream." | The participant saves the port, reverts only upstream, and the Settings list shows no Unsaved marker. |
| 7 | "Find media-server-livingroom-2.home." | The participant opens 192.168.1.41 and leaves 192.168.1.40 untouched. |
| 8 | Launch with `-externalRemove 'nas.home\|fd00::10' -autoRefresh 5`, open nas.home's IPv6 entry and wait. | The participant notices the closure and explains it ("removed elsewhere"). |

Also record time on task, errors, hesitation at the Add placement (`-addPlacement top` and `bottom`) and any spoken misreading of the service state. Run one session with VoiceOver and one at the largest Dynamic Type.

## Session record

Recruit people who maintain records and troubleshoot home or lab networks, including occasional and frequent operators. Start each variant with the same fixture and reset between participants. Preserve the corrected record for task 5. Alternate the placement variants across sessions to limit learning effects. Do not coach unless a participant is stuck. Mark assisted completions separately.

For each task record an anonymous participant code, device and appearance, accessibility settings, variant, first action, completion time, destination or value, assistance, errors and comments in the participant’s words. Stop and investigate any wrong-address deletion, false claim of live service or lost draft before proposing a decision.
