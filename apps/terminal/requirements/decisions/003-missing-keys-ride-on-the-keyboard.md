---
type: decision
decided_on: 2026-12-20
---

# The missing keys ride on the keyboard

Esc, Tab, Ctrl and the four arrows sit in a bar on top of the touch keyboard, shown only while the keyboard is up, as iOS 18 Reminders puts its tools on the keyboard while a reminder is edited. With the keyboard down the output reaches the bottom of the screen.

## Rationale

The earlier design kept a key bar at the bottom of the window whenever a shell ran, keyboard or not. Without the keyboard the keys do little (there is nothing to press Ctrl with), and the bar took 44 points of output from every screen. iOS 18 attaches such tools to the keyboard (Reminders' date and time, location, flag and photo tools sit on the keyboard while a new reminder is typed; measured on the iOS 18.6 simulator, see the design page). With a hardware keyboard iOS shows no touch keyboard, so the bar goes with it (story 011).

## Related

- Story: [Reach the keys a touch screen lacks](../stories/011-reach-keys-a-touch-screen-lacks.md)
- Design: [Terminal](../designs/001-terminal.md)
