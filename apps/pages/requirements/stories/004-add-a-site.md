---
type: story
importance: "Must have"
---

# Add a site

As a person using NeoCloud, I want to publish a folder of this machine as a site, so that others on my network can read
it in a browser.

## Acceptance criteria

- The person gives the site a name, a folder, and a port, hostnames or both, and is told what each is for as they do.
- The site can't be added until the name and folder are given and there is a port, a hostname or both. Something not
  given yet is not an error.
- The port is checked as it is typed: anything but a whole number from 1 to 65535 is refused with "The port is a number
  from 1 to 65535, like 8081.", and the person can tell which value it is about.
- Each of these is refused in one sentence, naming the value it is about: a name over 80 characters; a folder that is
  not a full path, is the root of the disk (also when it resolves there, as `/Users/..`) or is over 1024 characters; a
  hostname with a character other than letters, digits, hyphens and dots; a hostname over 253 characters, or with a part
  over 63; more than 20 hostnames; a port that is the port for hostnames or another site's port; a hostname another
  site has.
- Hostnames are lowercased, de-duplicated and sorted, and a trailing dot is dropped; commas and spaces both separate
  them.
- When the server runs on this machine's Docker, a folder that isn't there, or is a file, is refused ("The folder is not
  there.", "That is a file, not a folder."), and everything the person typed is kept.
- Once added, the site is on and open, any search is cleared, and the server is rebuilt.
- A site can't be added while another change is being made, or when there are 100 sites already.

## Related

- Story: [Keep or discard unsaved changes](008-keep-or-discard-unsaved-changes.md)
- Story: [Add a site as an agent](017-add-a-site-as-an-agent.md)
- Design: [Pages](../designs/001-pages.md)
- Decision: [Folders are checked only on this machine's Docker](../decisions/004-folders-checked-only-on-this-machine.md)
