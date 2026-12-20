---
type: story
importance: "Must have"
---

# Browse sites

As a person using NeoCloud, I want to see every site I have set up, with its folder and how it is reached, so that I
can tell them apart without opening each.

## Acceptance criteria

- Sites are in alphabetical order, ignoring case, and the person can tell how many there are.
- For each site the person can read its name and, without opening it, either its addresses (when it is on and served),
  that it is off, that it is not served yet, or why its folder is missing.
- The person can narrow the sites to those that are on, those that are off, and those whose folder is missing, and can
  tell how many each holds before choosing.
- The site the person has open stays marked among the others.
- With no sites, the person is told that a folder of this machine can be published as a site, and can start adding one
  from there.
- What is shown keeps up with the server and the sites by itself, within about five seconds of a change, without the
  person asking.

## Related

- Story: [Find a site](014-find-a-site.md)
- Design: [Pages](../designs/001-pages.md)
- Decision: [Pages follows iOS 18 Settings](../decisions/003-pages-follows-settings.md)
