---
type: design-brief
status: "PROPOSAL"
---

# Liquid Glass study: brief

Design: [005](005-liquid-glass.md). Evidence: [007](007-liquid-glass-evidence.md). Not approved.

## Participants

Run task-based sessions with at least five representative people: people who use a calculator for everyday sums, including at least one who works mainly by keyboard and one who uses VoiceOver or large text. Record observations per session in 007, separate from automated checks and the self-test. Store no personal data: use participant codes (P1, P2, …), device and settings only.

## Setup (observer only)

```sh
bash requirements/prototype/CalculatorGlass.sh --selftest              # SIMULATOR=<udid>, KEEP_BUILD=1 to keep the log
bash requirements/prototype/CalculatorGlass.sh --installed
bash requirements/prototype/CalculatorGlass.sh --installed --narrow    # iPad: 360 × 420 frame
bash requirements/prototype/CalculatorGlass.sh --opaque                # fallback, for comparison
bash requirements/prototype/CalculatorGlass.sh --installed --keys '7+1' --fail-once
bash requirements/prototype/CalculatorGlass.sh --installed --latency 4500
```

## Task prompts (read to participants)

Read only the prompt. Do not name keys or point.

1. "You entered 12.6 instead of 12.5. Correct it, make it negative and express that percentage as a decimal." *(Set up: type `12.6` for the participant first.)*
2. "Show that result, then multiply it by 4."
3. "Now divide that by zero."
4. "Carry on and work out 7 times 6."
5. "Do the same calculation again using only the keyboard."
6. "Leave Calculator and come back to it." *(installed)*
7. "Start a fresh calculation from the window's own controls." *(installed)*
8. "Turn the device while you are partway through a number, then finish it."

## Observer key

Scenario: `12.6` → Backspace → `5` → sign → `%` → `=` → `× 4 =` → `÷ 0 =` → `7 × 6 =`.

| Step | Result | Working |
| --- | --- | --- |
| Correct 12.6 | `12.5` | blank |
| Sign | `-12.5` | blank |
| `%` | `-0.125` | blank |
| `=` | `-0.125` | `-0.125` |
| `× 4 =` | `-0.5` | `-0.125 × 4` |
| `÷ 0 =` | `Can’t divide by zero` | `-0.5 ÷ 0` |
| `7 × 6 =` | `42` | `7 × 6` |

Keyboard: digits and `.`; Backspace; `n` or `_` for sign; `%` (Shift-5); `*` (Shift-8) or `x`; `/`; `+` (Shift-=); Return, newline or `=` to evaluate; Escape for All clear. Keyboard-only alternative where a key does not arrive: Tab rings AC and Shift-Tab rings `=`, each further press moves one key in reading order, and Space presses the ringed key (for example, reach Backspace and press Space).

## Observable success criteria

- Each expected result is reached without starting over, and the participant can say what the working shows.
- Correction removes only the last digit: `12.5`, never `12.65`.
- The error reads in full and the next number continues normally.
- After leaving and returning, the same result and working are back; after a fresh start, `0` and no notice.
- After turning mid-entry, the partly typed number is intact and nothing is clipped.

## Reviewer checks

- **Failure:** with `--keys '7+1' --fail-once`, press `=` once: `1` and `7 +` stay visible and the line "Connection failed. Try again." appears above the working without covering anything. Press `=` again: `8`, and the line is gone. Repeat at 360 × 420 and in short landscape.
- **Interrupted Close:** with `--installed --latency 4500`, enter `2+3`, press `=`, then open the window menu and choose Close within 4.5 s. Reopen: `0`, no notice; the old `5` never appears.
- **Keyboard:** Tab, Shift-Tab, Space and newline as above; with `--installed`, at the Home Screen and while the window menu is open, typing should change nothing; Command shortcuts reach the system. Direct Backspace, Escape and Return via XCUITest `typeKey` did not produce UIKit presses on the simulator used so far; record them as untested unless a real keyboard is used.
- **Window button (`--installed`):** hidden at Home; glyph fades to 60 % about 2 s after open, reopen or reload; VoiceOver still finds and activates it; popover rows 48 pt nominal, verify at least 44 pt rendered.
- **Sizes and settings:** 360 × 420 standalone and installed, iPhone portrait and landscape, iPad mini, 11 and 13, `--narrow`, desktop-size window; largest Dynamic Type, Increase Contrast, Reduce Transparency, Reduce Motion, VoiceOver.

## Proposed acceptance wording (not approved)

- The keypad is grouped by one glass panel sized to its keys; keys are opaque in shipping colours; the display is opaque.
- With Reduce Transparency or Increase Contrast, no glass is drawn.
- Every key's target is at least 44 × 44 pt at 360 × 420, standalone and installed.
- The result and an error are never truncated, and a failure notice never covers the result, working, keys or window control.
- A hardware Backspace removes one character.

## Accessibility identifiers

`calculator`, `calculator-title`, `calculator-display`, `calculator-caption`, `calculator-result`, `calculator-keypad`, `calculator-network-error`, `calculator-narrow`, `calculator-key-clear`, `calculator-key-toggleSign`, `calculator-key-percent`, `calculator-key-op-divide|multiply|minus|plus`, `calculator-key-digit-0…9`, `calculator-key-dot`, `calculator-key-backspace`, `calculator-key-equals`, `nc-frame`, `nc-frame-menu`, `nc-frame-home`, `nc-frame-reload`, `nc-frame-close`, `nc-home`, `nc-home-calculator`.
