---
type: decision
status: proposed
proposed_on: 2026-12-15
---

# The composer answers a waiting request

*Proposed with the [Liquid Glass design](../designs/003-liquid-glass.md); awaiting the product owner's approval. It changes part of [Permission requests are answered in the conversation](009-permission-requests-are-answered-in-the-conversation.md).*

A permission request still appears in the transcript where the agent made it, with its title. While it waits, its options are not buttons on that card: the composer's glass bar becomes the answer. The bar shows the request's title, its **whole** command in a box that scrolls sideways (never cut), one button per option in the agent's order, and Stop. The command is shown once: in the bar while the bar answers that request (the bar is always on screen), and on the card otherwise (a request waiting its turn, one the bar cannot answer because Docker or a removed agent takes it, and every answered request). The oldest request is selected first. Next request cycles through the queue without answering. The selected card has a stronger border. Choosing records the answer on that card and selects the oldest remaining request. The draft returns when the queue empties.

While a Docker or removed-agent notice replaces the answer, the command stays on the card. The notice points to Stop in the chat menu while work is pending.

The bar is one glass shape; its controls are flat. If it would grow past a height cap (large text, a short screen), its content scrolls under a pinned header that keeps Stop in view.

Each request has its own identity: its chat and its place in that chat's transcript. Its options take no taps for 0.8 seconds after it reaches the bar, and the pause restarts for each new request and whenever the chat is shown again, even when the request is unchanged, so a tap meant for the message field, or for the request before, cannot answer it. A tap is accepted only for the request the bar shows now, once armed, and only for an option it offered; any other tap does nothing. A draft typed before the request arrived is kept and returns with the field. The request is announced to assistive technology each time it reaches the bar.

The rules of decision 009 are kept: a request is never a modal, at most one option is filled, and a waiting request counts as working. **Changed from 009:** the filled option is the first, in the agent's order, that the agent explicitly marks as allowing once (ACP `allow_once`), wherever it sits; any further allow-once option is plain. A persistent option (`allow_always`, `reject_always`) is never filled, and if no option is marked allow-once, none is filled. Labels and position never determine the scope of an option. Order only breaks a tie between explicit one-time options.

## Rationale

- While a request waits, nothing can be sent, so the message field has no use. Putting the answer there makes the bar always show what the agent needs next.
- Story 011 says a request "stays until it is answered, however far the person scrolls". A card scrolls away; the composer does not. The person can read back through the transcript and still answer without scrolling down to find the buttons.
- The answer sits in thumb reach on a phone, as the system's own input controls do, and floats over the transcript as Liquid Glass. That keeps the card in the transcript as content (solid) and the controls in the glass layer ([decision 015](015-glass-is-for-controls-content-stays-solid.md)).
- **Risk: accidental approval.** A request arrives on the agent's timing, and the bar changes under the person's thumb from a text field into a panel with a full-width filled Allow Once (found in the independent review of design 003). The pause before the options take taps is the mitigation; the [brief](../designs/004-liquid-glass-brief.md) asks usability testing to confirm it is enough.
- The card keeps the context that decision 009 protects: the request is still read beside what led to it, and its whole command is always on screen, in the bar while it waits there and on the card otherwise.
- Emphasising a persistent grant makes a one-time decision into a standing one with a single tap. Filling only an explicit allow-once keeps the easy choice the narrow one.

Only the composer offers actions, so there is one place to answer. The [simulator checks](../designs/003-liquid-glass.md#verify) cover answering just the second of two requests.

## Related

- Story: [Answer a permission request](../stories/011-answer-a-permission-request.md)
- Story: [Stop the agent](../stories/012-stop-the-agent.md)
- Design: [Agents in Liquid Glass](../designs/003-liquid-glass.md)
- Decision: [Permission requests are answered in the conversation](009-permission-requests-are-answered-in-the-conversation.md)
- Decision: [Glass is for controls; content stays solid](015-glass-is-for-controls-content-stays-solid.md)
