---
type: design
---

# Terminal component model

The TouchKey atom gives each labelled or symbolic key its accessible name and exposes the Ctrl state. The TouchKeyBar molecule orders the seven keys and keeps pointer interaction from moving input focus. The terminal workspace decides when a session is usable, owns Ctrl and translates presses into terminal input.

The [touch-key scenarios](../../tests/ui/touch-keys.spec.js) use an input as a focus probe and display the emitted key locally. They never open a session. Verify the real keyboard and session lifecycle against [the touch requirements](../stories/011-reach-keys-a-touch-screen-lacks.md).

## Session controls

The [status bar](../decisions/006-say-the-state-in-a-bar.md) and touch keys form the SessionControls organism. A failed start offers Try Again. An ended session offers New Session. Starting shows progress, running hides the bar, and a temporary interruption keeps the keys usable. The workspace owns connection state, keyboard focus and the callbacks.

The [session checks](../../tests/ui/session.spec.js) verify the recovery actions and input availability. The Storybook callbacks record only which action was chosen.

See the [Phase 2 layout and interaction checks](phase-2.md).
