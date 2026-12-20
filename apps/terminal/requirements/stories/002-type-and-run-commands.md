---
type: story
importance: "Must have"
---

# Type and run commands

As a person using the shell, I want everything I type to reach the shell as I typed it, so that commands, editing keys and full-screen programs work as they do in any terminal.

## Acceptance criteria

- Typed characters, Return and Backspace reach the shell in the order they were typed, and its output appears as it is printed.
- Control keys work: Ctrl-C interrupts a running command, Ctrl-D on an empty line ends the shell, Ctrl-L clears the screen.
- Full-screen programs and colour output draw correctly: vim, less, htop and a 256-colour test pattern are the programs checked.
- With a hardware keyboard, typing goes to the shell as soon as Terminal is in front, Tab goes to the shell while it runs, and every Terminal action other than typing can also be reached from the keyboard.
- The shell's own messages, such as "command not found", appear in its output. They never become Terminal's own errors.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Reach the keys a touch screen lacks](011-reach-keys-a-touch-screen-lacks.md)
