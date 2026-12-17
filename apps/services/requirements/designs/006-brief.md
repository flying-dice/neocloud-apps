---
type: design
status: "PROPOSED"
---

# Services · Moderated session brief

[Design decisions](005-glass.md) · [Fixtures and replay](007-study.md)

**Question.** Can someone tell what the machine reported, how current the answer is and whether they can change it? Compare the current tablet top field and phone bottom search with the proposed search and refresh group. Do not explain the state colours, refresh icon or read-only limits in advance.

Recruit at least five representative operators. Include people familiar with Windows SCM and systemd, occasional triage users and people who use accessibility features or an external keyboard. Use the participant's usual input. Include an iPhone, an iPad mini and a wide window across sessions. Obtain consent, allow stopping, use invented data and avoid capturing sensitive information. Budget 20 minutes per person.

Use a matched test inventory for the comparison, rotating order and using equivalent service names to reduce recall. The reference screenshots have different fixtures and cannot establish comparative performance. If a matched interactive baseline is unavailable, record the proposal tasks alone and ask for a separate qualitative comparison.

| Say to the participant | Observe without prompting |
|---|---|
| “Which services count as running? Find the service that opens the connection to the shared build cache. How many are in this group?” | Finds Running, includes Starting, searches by description and distinguishes four in scope from one match. |
| “Read its current state. Ask for a newer reading. What changed? Return to where you found it.” | Inspects cache-relay, sees Starting then Running, recognises the same service and retains the query on return. Watch for any belief that they started it. |
| “What went wrong with the certificate service? Now look for failures on this second machine.” | Distinguishes cert-renewer's access error from an empty Failed filter. Does not describe Unknown as Stopped or treat an empty approved set as the entire machine. |
| “How would you check the worker's restart policy? What could you change here?” | Finds Not Available. Does not infer a switch, restart, program path or permission. |
| “Get another reading. Is it current? What would you do next?” | With stale data, notices the warning before relying on a value. Retries. In the missing-manager case identifies the reason without assuming zero services. |
| “You left the worker open while another operator replaced it. Check again twice. Is this still the original service?” | Sees removal followed by a new row of the same name. Opens the replacement deliberately. Repeat while turning or resizing the device. |

Start fresh for the first two tasks together. For the third use ordinary All Services, then `-emptyFilter` and `-empty`. Reset for the fourth task. Use `-stale`, then `-unavailable` for the fifth. Start the last task on a wide tablet with `-removed`. Let people try first, then ask what they expected. Record any help before asking another question.

For each task record anonymous participant code, device and input, settings, build, condition and order, first action, elapsed time, outcome (unassisted, assisted or incomplete), wrong turns, state interpretation and one consented quote. Report denominators per task. Separate observation from proposed remedies. Flag any belief that refreshing changed a service, stale readings taken as current or confusion over a replacement for another design pass.

**Research status.** No representative sessions conducted. Keep participant outcomes separate from automated evidence. Product decisions and release approval remain open.
