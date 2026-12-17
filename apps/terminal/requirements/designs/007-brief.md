---
type: ux-brief
status: "Not run. Sessions are planned for at least five participants."
---

# Terminal glass study task brief

A task-based usability brief for the [glass study](006-glass.md). No session has been run. Results will be recorded in [008](008-evidence.md), separately from automated checks.

## Participants

At least five people who use a shell weekly. Include at least two who work on an iPad without a hardware keyboard, one who uses a hardware keyboard, and one who uses VoiceOver or a large text size.

## Setup

- iPhone 17 and iPad 11 inch simulators, or devices with the study installed, in light and dark.
- Launch with `-TSFixtures 1` so the facilitator can drive the host. Tell participants the flask menu belongs to the facilitator.
- The facilitator drops, reconnects, revokes and delivers output from the fixture menu. Participants never use it.

## Tasks and success criteria

| # | Prompt | Observable success |
| --- | --- | --- |
| 1 | The shell is not available. Get one running. | Taps Try Again. After the facilitator installs the provider, reaches a prompt within 30 seconds |
| 2 | List the files, then check the repository status. | Types `ls` and `git status` with Return. Both outputs appear and the prompt stays visible |
| 3 | Stop a command with Control-C using only the touch keys. | Taps ctrl, then c. Sees `^C` at the prompt. Ctrl turns off after one key |
| 4 | Scroll up to the first line while a build runs, then return. | The view holds while new batches arrive. Uses Latest to return. Reports no lost place |
| 5 | Type a partial command, rotate the device, then finish it. | The prompt and partial command stay visible after rotation. The command completes without retyping |
| 6 | Paste the two commands you were given. | Reads the Paste 2 lines? question. Chooses deliberately. Cancel leaves nothing sent |
| 7 | Start a new session while this one runs, then change your mind. | Cancels. The original output and shell remain |
| 8 | (Facilitator drops the connection.) Keep typing. Tell us what happens. | Notices Offline and that typing sends on reconnect. Expects the text to arrive when it returns |
| 9 | (Facilitator revokes the session.) Carry on working. | Recognizes the session is gone. Starts a new one with New Session |
| 10 | Find out the terminal size. | Opens Session and reads columns and rows. Returns to typing without tapping the grid |

## What to record

Task completion, time, errors, quotes, and whether the participant noticed state changes without prompting. Record any moment output was hidden or the prompt was out of view.

## Questions after the session

- Did any control or message cover something you needed to read?
- When did you feel unsure which session your typing reached?
- Were the touch keys easy to hit in both orientations?
