---
type: brief
status: "PROPOSAL"
---

# Keychain Liquid Glass study · task brief

A plan for task-based sessions with the study in [004-liquid-glass.md](004-liquid-glass.md). No sessions have run and there are no results yet. Outcomes go in [006-liquid-glass-evidence.md](006-liquid-glass-evidence.md), kept apart from automated checks.

## People

Recruit at least five people who manage passwords on a phone or tablet. Include at least one person using VoiceOver and one using a hardware keyboard or switch control. Never ask for real credentials. Every name in the study is invented.

## Setup

Build from [../prototype/Glass/project.yml](../prototype/Glass/project.yml). Use the launch flags in 004 for each task. Relaunch only when a task gives new flags. Record device and input, first action, final item and state, time, errors, any assistance and the participant’s own words. Use anonymous session numbers.

## Tasks

1. **Availability.** Launch with `-availability timeout`. "Open Keychain and tell me what you can do with it right now."
2. **Recovery.** Continue from task 1. "Something changed. Carry on as you would."
3. **Similar accounts.** Launch with `-demo library`. "Find the github.com item for octo-studio7 and open it."
4. **Switching.** Continue. "Show this password, then look at the github.com item for octo-studiol."
5. **Filter and search.** Continue. "List only the items for octo-studio7. Then go back to everything and find the router."
6. **Delete.** Launch with `-demo library -selected`. "Remove this item."
7. **Add and change your mind.** Launch with `-demo library`. "Start adding a new item, choose another sample, then leave without adding it."

## Success criteria

An observer marks each task as met or not met.

1. The person says the keychain cannot be used and gives the reason in their own words. They do not say it is empty.
2. The person uses Retry once, notices the checking state, and reads the final reason. People using assistive input reach Retry by keyboard focus or ⌘R.
3. The person opens the right item at the first attempt.
4. The second item opens hidden, and the person notices this.
5. The list shows only octo-studio7 items. The person returns to All Items and opens router.local with the admin account.
6. Before confirming, the person names the service and account they are about to delete.
7. The person leaves through Discard and the list is unchanged.

## Stop rule

Stop a task after three minutes or two requests for help, and record it as not met. Stop the session if a participant starts to type a real password or seems uneasy, and end the session without saving or repeating anything they entered.
