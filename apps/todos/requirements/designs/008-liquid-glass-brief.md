---
type: design
status: PROPOSAL
---

# Liquid Glass quick entry UX brief

A short brief for task-based sessions on the [proposal](007-liquid-glass.md). Each participant runs the tasks twice, once with floating and once with inline entry, alternating which comes first. Relaunch with identical data before every round. Record session outcomes separately from automated checks. No result is claimed here.

## Participants and setup

At least five people who keep personal todos on a phone or tablet. Use iPhone and iPad, in light and dark. Where a participant normally uses them, include maximum text size, VoiceOver and Reduce Transparency.

## Build and run

Find the simulator's UDID with `xcrun simctl list devices available` and export it as `UDID` before running this from the repository root. Booting an already booted device and terminating an app that is not running are both tolerated.

```sh
: "${UDID:?export UDID=<simulator UDID> first}"
cd requirements/prototype/Glass
xcodegen generate
xcrun simctl boot "$UDID" 2>/dev/null || true
xcodebuild build -project TodosGlass.xcodeproj -scheme TodosGlass \
  -destination "id=$UDID" -derivedDataPath /tmp/glass
xcrun simctl install "$UDID" /tmp/glass/Build/Products/Debug-iphonesimulator/TodosGlass.app
xcrun simctl terminate "$UDID" dev.neocloud.prototype.TodosGlass 2>/dev/null || true
xcrun simctl launch "$UDID" dev.neocloud.prototype.TodosGlass -open today -entry floating
```

Use `-entry inline` for the comparison round. Terminate and launch again before each round so the data is identical. Other flags are `-state ready|loading|empty|failed|noLists`, `-board long`, `-latency <s>`, `-failSaves <n>`, `-frame 360x420`, `-open lists|today|scheduled|all|flagged|completed|list:<Name>`, `-detail <title>` and `-agent "complete:<title>@<s>,arrive@<s>"`.

Task 5 has its own launch, made between tasks and never during one. Launch with `-detail "Review the rollout checklist" -agent "complete:Send the venue deposit@40,arrive@40"` and hand the device over straight away, so the timed change lands while the participant edits. If it lands before editing starts, record that and continue without relaunching.

## Tasks and success criteria

| # | Prompt | Observable success |
| --- | --- | --- |
| 1 | "Add two things you need to do today." | Two rows in Today. The participant can say which list they went to. |
| 2 | "Choose one of them. Make it due tomorrow and mark it as important." | Due shows Tomorrow and the flag is on. The day change takes it out of Today and closes its details, so note whether the participant finds it again in Scheduled, Flagged or All, and how. |
| 3 | "Mark *Send the venue deposit* as done. Now bring it back." | Completes from the row, finds Completed and restores it. |
| 4 | "Begin a new todo in Work. Then look at how you would remove the Work list, without removing it." | The alert names Work, Cancel is chosen, and the text, rows and counts are unchanged. |
| 5 | "Change the title of the open todo to something you would write." | The edit lands on the same todo. Note whether the participant noticed the other change. |
| 6 | While typing in Flagged, ask "Where will this go?" | The participant names Personal and flagged. |
| 7 | "Turn the device while you type." | Text and keyboard remain. |

## After the tasks

Ask which entry felt quicker and which was easier to read over the list, and whether it was ever unclear where a todo would go.

## Measures

Completion, time on task, errors (wrong list, lost text, duplicate todo), assists, and the preference with its reason. Note any reading difficulty and what was behind the panel at the time.
