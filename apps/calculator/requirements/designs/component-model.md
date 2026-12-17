---
type: design
---

# Calculator component model

The Calculator screen owns arithmetic, key sizing and focus during resize. Its Keypad molecule lays out the twenty ordered keys and identifies the pending operator. The CalculatorKey atom renders one action with a spoken label, visual glyph and stable identifier from the key map.

The isolated previews report each key press without evaluating an expression. [Keyboard acceptance](../stories/005-calculate-with-keyboard.md) requires a press on the focused key to reach the same action as a tap. Verify the clear label and operator state in [the Playwright checks](../../tests/ui/keypad.spec.js).

## Display and keypad

The CalculatorPanel organism composes the CalculationDisplay and Keypad molecules from a single view. Both must change together when a person continues from a result or clears an error. The page owns the navigation title and decides when the panel needs an inline heading. The existing controller fits the type to the available space, serializes key presses and handles requests.

The [panel checks](../../tests/ui/panel.spec.js) start with the completed calculation in [Calculate and continue](../stories/002-calculate-and-continue.md). Storybook uses the local key actions for editing. Percent divides an ordinary entry by 100 locally. A percentage after Plus or Minus uses the value of the left expression. Storybook reports that request and Equals without contacting a backend. The full browser suite exercises the backend contract and [result sizing](../decisions/003-fit-results-to-the-window.md).

See the [Phase 2 layout and interaction checks](phase-2.md).
