---
type: decision
status: proposed
proposed_on: 2026-12-15
---

# Glass is for controls; content stays solid

*Proposed with the [Liquid Glass design](../designs/003-liquid-glass.md); awaiting the product owner's approval.*

Agents uses Liquid Glass only for the layer that controls the window: bars and their buttons, the sidebar, the composer and what it becomes (the answer to a request, Docker's state, a removed agent's note), the load failure banner, sheets, popovers, menus and confirmation dialogs. What people read is content and stays on solid ground: messages, replies, thoughts, plans, tool and file rows, permission cards, code, tables and form rows.

Glass comes from the system: its navigation split view, toolbars, sheets, popovers, menus and dialogs, and the `.glass` and `.glassProminent` button styles. Custom glass shapes are used in three places: the composer bar and its round Send or Stop button (in one glass container, so they merge and morph), the send-error capsule above the bar, and the load-failure banner under the sidebar's bar. Nothing paints its own blur or gradient to imitate glass, and nothing inside the transcript is glass. Glass is never nested: a glass panel (the answer, Docker's state, the load-failure banner) is one glass shape, and the controls inside it (options, Stop, Try Again, Retry) are flat.

The transcript runs edge to edge beneath the floating bars, which soften its edge as it scrolls under them. There are no grey bar backgrounds and no hairlines.

Prominent controls (Send, the allow-once option, Save, Edit Agent…, Retry, Try Again and the sidebar's selection) use the fill roles below; the + for Add Agent is plain glass. Each fill is darker than the text-tint blue, so white text and symbols on it pass 4.5:1 in both appearances as rendered.

| Role | Used for | Light | Dark |
| --- | --- | --- | --- |
| Text tint | Tinted text and symbols | #0066CC | #409CFF |
| Bubble fill | The person's messages (flat) | #0066CC | #0A5BC4 |
| Glass fill | Prominent glass controls (Send, Save, Edit Agent…), the sidebar's selection | #00509F | #0A5BC4 |
| In-panel fill | Flat filled controls inside a glass panel (Allow Once, Try Again, Retry) | #00509F | #0A5BC4 |

## Rationale

- Apple's guidance for Liquid Glass reserves it for the navigation and control layer that floats above content. Glass behind long reading lowers contrast and draws attention to itself.
- System components get Liquid Glass, its motion and its accessibility settings (Reduce Transparency, Increase Contrast) for free. The previous prototype drew its own bars, dialogs and menus because macOS's `ImageRenderer` could not draw the platform's; an iOS prototype captured from the simulator has no such limit.
- One fill family for "the thing to press" keeps the single filled button rule (`CTRL-02`, decision 009) legible across the window.
- Measured: the text-tint blue (#0066CC light, #409CFF dark) is 2.8:1 under white text in dark mode (computed), too low for a fill. Glass also renders its tint lighter than the colour given: a #0066CC tint came out #007CD4, 4.31:1 under white. So flat fills use #0066CC / #0A5BC4 (5.57:1 and 6.35:1), and glass fills use #00509F / #0A5BC4, which render as #0065AE / #0072CE (6.00:1 and 4.88:1, read from the simulator captures). The flat fills inside glass panels (Allow Once, Try Again, Retry) use the same #00509F / #0A5BC4 and measured 7.93:1 and 6.35:1 against white in the updated iPhone 17 captures.
- On the web, Framework7's glass is a CSS approximation, not the system material. Its 9.4 `.ios .messagebar textarea` rule uses an undefined `--f7-glass-backdrop`, so the web build must check computed styles, not the source CSS ([design 003](../designs/003-liquid-glass.md#handoff-specs-for-framework7)).

## Related

- Story: [Browse agents and chats](../stories/001-browse-agents-and-chats.md)
- Story: [Send a message and follow the reply](../stories/010-send-a-message-and-follow-the-reply.md)
- Design: [Agents in Liquid Glass](../designs/003-liquid-glass.md)
- Decision: [The composer answers a waiting request](014-the-composer-answers-a-waiting-request.md)
- Decision: [Agents and chats, then the chat: two columns that collapse to a stack](005-two-columns-that-collapse-to-a-stack.md)
