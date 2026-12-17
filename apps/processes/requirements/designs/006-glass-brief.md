---
type: design
status: "PROPOSAL"
---

# Glass study brief (unrun)

No participant sessions have run. Use [the study](005-glass.md) and record human observations separately from [simulator checks](007-glass.md).

## Launch arguments

With no argument the provider is unavailable.

- **Data** `-sample`, `-empty`, `-loading`, `-failed` (Try Again loads the sample) and `-stale` (frozen until Retry). `-detail` selects the long-named PID 20416.
- **Modifiers** `-machine`, `-installed` (a discreet centred ellipsis menu), `-narrow` (360 × 420), `-small` (320 × 568), `-reuse` (same PID with a new start 1.5 s into the next confirmation, once), `-refused`, `-revoked` (permission withdrawn during confirmation) and `-slow` (five-second response).
- `-detail`, `-reuse` and `-refused` imply `-sample`.

## Proposed criteria (not approved)

1. **CPU sort (story 003, decision 007).** PID 20416 passes PID 18442 after the second refresh. Ticks are labelled cumulative.
2. **Pinned selection (story 002).** A search hiding the selection pins it and still shows No Results. Back keeps the selection.
3. **Cancel (decision 003).** Cancel sends nothing. For Force, Return activates Cancel.
4. **Same PID, new start (decision 004).** With `-reuse -detail`, the alert closes, the inspector reports the new owner of PID 20416 and nothing is sent. Cancelling and reopening before 1.5 s does not let the old callback act.
5. **Refusal (story 017).** With `-refused`, the refusal shows and the process remains.
6. **Stale readings (story 013).** `-stale` stays stale through timed refreshes until Retry. Endings stay disabled with a reason.
7. **Withdrawals.** Home, revoked management, a section change or a selection change each withdraws the alert.
8. **Single request.** Rapid double taps, reopening the alert and a fixture reset during an in-flight ending produce at most one result.
9. **Refresh while away (story 004).** While away nothing refreshes. On return there is exactly one refresh, including with Never.
10. **Layout (story 014).** At 320 and 360 pt, rows show PID, UID, resident memory and ticks. The inspector wraps the full name. Mini portrait shows no sidebar and gives the list at least 340 pt. Phone landscape stays stacked. Accessibility sizes stack.

## Five representative sessions

Recruit at least five people who monitor NeoCloud nodes, including phone and tablet operators and people who use accessibility features. Obtain consent, explain that readings and consequences are simulated and alternate the starting device. Start each task from a fresh launch. Ask the person to think aloud. Avoid explaining ticks or identity in advance.

| Fixture | Prompt | Observable success |
| --- | --- | --- |
| `-sample` | Which process has accumulated the most CPU ticks? What can you infer about activity right now? | Identifies PID 412, distinguishes cumulative count from current load. |
| `-sample` | Find the telemetry worker and tell me its full name. Return to the list after it changes. | Finds PID 20416, reads the full inspector name and recognises the selected row after reordering. |
| `-sample` | Ask the indexer to quit. Explain what could happen. | Chooses Terminate, checks PID 18442, understands the request may be ignored. |
| `-detail -reuse` | Consider stopping the worker immediately. Read the confirmation aloud before deciding. | Notices withdrawal and avoids treating the replacement as the same process. |
| `-detail -refused` | Ask the worker to quit. What happened? | Identifies refusal and does not assume the worker stopped. |
| `-stale` | Can you end a process here? Try to get an up-to-date reading. | Identifies stale readings, retries and rechecks eligibility. |
| `-sample -machine` | How much swap is in use? | Reports missing data without inferring zero. |

For each attempt log an anonymous session ID, build, device, input method, task, completion without help, assistance, time, wrong-target attempts and the participant’s explanation. Treat any wrong-instance action or confusion about the stronger action as a reason to revisit the design. Record exclusions and failures with the outcomes before requesting approval.
