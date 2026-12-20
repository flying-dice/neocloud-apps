---
type: decision
decided_on: 2026-12-20
---

# Sessions are listed in one window, as Messages lists conversations

Terminal holds several sessions in one window and lists them, as iOS 18 Messages lists conversations: each row is a session, titled by the shell's own window title (or "Session N" when it sets none), with the time of its last output and the last line it printed beneath. Opening Terminal goes straight into a new session; the list is one step back on iPhone and beside the session on iPad.

## Rationale

The earlier design gave each window one session and no list. An installed web app has one window on iPhone and usually one on iPad, so that design allowed one shell on those devices, which fails story 013 ("run a build in one and read logs in another, even on a phone"). Options weighed:

| Option | Built | Verdict |
| --- | --- | --- |
| One session per window (as before) | Reasoned | Fails story 013 on iPhone and iPad, where a web app has one window. |
| Tabs across the top, as Safari's tab bar on iPad | Reasoned | No tab bar in the house style; tabs say nothing about what each session last printed. |
| A list of sessions, as Messages' conversations | Built | Shows which sessions run and what each last printed (story 013), lets a session be ended by swiping its row (story 019), and lays out on iPad as Chats does (rules 19 and 20). |

Opening straight into a session keeps story 001's "no choice first": the list is a back step away, as Messages restores the conversation it was showing. Decided by the design agent under the migration brief (iOS 18 settles open questions); the product owner reviews it with the NEOC-580 packet.

## Related

- Story: [Open a shell](../stories/001-open-a-shell.md)
- Story: [Run several sessions](../stories/013-run-several-sessions.md)
- Story: [End a session I no longer need](../stories/019-end-a-session.md)
- Design: [Terminal](../designs/001-terminal.md)
