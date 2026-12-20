---
type: story
importance: "Must have"
---

# See what the server is doing

As a person using NeoCloud, I want to see at a glance whether my sites are being served, so that I know whether anyone
on my network can reach them.

## Acceptance criteria

- Wherever the person is among their sites, they can tell in one look whether the server is serving, without opening
  anything else.
- The state is said in words, never by colour alone.
- With no sites it says there are none yet; with sites that are all off, that every site is off; with sites that are on
  but whose folders are all missing, that there is nothing to serve.
- When the server serves as configured it says how many sites it serves ("Serving 1 site", "Serving 6 sites"), counting
  only sites that are on and whose folder exists.
- While the server is being rebuilt it says it is restarting, or turning off when nothing is left to serve, and shows
  that it is working.
- When the server is not serving as configured it says which way: running with older settings, restarting over and
  over, or not running.
- While the server is being rebuilt, no site claims to be served yet.
- The person can tell which Docker the server runs on: this machine's, or another machine's by its address.

## Related

- Story: [Fix a server that is not serving](009-fix-a-server-that-is-not-serving.md)
- Design: [Pages](../designs/001-pages.md)
- Decision: [The server is one container, rebuilt on every change](../decisions/002-one-server-rebuilt-on-every-change.md)
