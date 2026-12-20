---
type: requirements-index
status: "DRAFT"
---

# Pages product requirements

Pages publishes folders of this machine as websites that others on the person's network can read in a browser. It is
for a person running a NeoCloud node who wants to share a folder of static files (a blog, docs, a status page) without
running a web server themselves, and for the agents that work for them and want to publish what they made.

## Objective

A person can publish a folder as a site in under a minute, see at a glance whether their sites are being served, and
get them served again when they aren't, without knowing Docker or nginx.

## Stories

- [See what the server is doing](stories/001-see-what-the-server-is-doing.md)
- [Browse sites](stories/002-browse-sites.md)
- [Open a site's address](stories/003-open-a-sites-address.md)
- [Add a site](stories/004-add-a-site.md)
- [Edit a site](stories/005-edit-a-site.md)
- [Turn a site on or off](stories/006-turn-a-site-on-or-off.md)
- [Remove a site](stories/007-remove-a-site.md)
- [Keep or discard unsaved changes](stories/008-keep-or-discard-unsaved-changes.md)
- [Fix a server that is not serving](stories/009-fix-a-server-that-is-not-serving.md)
- [Know when a folder is missing](stories/010-know-when-a-folder-is-missing.md)
- [Set the port for hostnames](stories/011-set-the-port-for-hostnames.md)
- [Choose which Docker](stories/012-choose-which-docker.md)
- [Read the server's log](stories/013-read-the-servers-log.md)
- [Find a site](stories/014-find-a-site.md)
- [Recover from a failed load](stories/015-recover-from-a-failed-load.md)
- [List sites as an agent](stories/016-list-sites-as-an-agent.md)
- [Add a site as an agent](stories/017-add-a-site-as-an-agent.md)
- [Remove a site as an agent](stories/018-remove-a-site-as-an-agent.md)
- [Use Pages on any NeoCloud node](stories/019-open-the-pages-workspace-on-neocloud.md)

## Designs

- [Pages](designs/001-pages.md): the SwiftUI prototype's handover.
- [Pages API](designs/002-pages-api.md): the operations for agents.

## Decisions

- [Agents list, add and remove sites, nothing more](decisions/001-agents-list-add-and-remove.md)
- [The server is one container, rebuilt on every change](decisions/002-one-server-rebuilt-on-every-change.md)
- [Pages follows iOS 18 Settings](decisions/003-pages-follows-settings.md)
- [Folders are checked only on this machine's Docker](decisions/004-folders-checked-only-on-this-machine.md)
- [A site is turned on or off from the list by swiping, and in the site by its switch](decisions/005-turn-on-or-off-from-the-list-by-swiping.md)
- [A site that is changing says so in its own row](decisions/006-a-changing-site-says-so-in-its-row.md)
- [On iPad, Log and Settings open beside the list](decisions/007-log-and-settings-open-beside-the-list.md)
- [Each setting is changed on its own page](decisions/008-each-setting-is-changed-on-its-own-page.md)

## Non-functional requirements

- Works on an iPhone (393 by 852 pt) and an iPad (810 by 1080 pt and wider), portrait and landscape, and in a window as
  narrow as 320 pt, with nothing cut off or overlapping.
- Light and dark follow the system, live. Text meets 4.5:1 contrast, large text and graphics 3:1, in both.
- No state is told by colour alone: every state also has words.
- Every target is at least 44 by 44 pt. Everything can be reached and done with a hardware keyboard, and is named for
  VoiceOver (a site's switch by the site's name).
- A tap answers within about a third of a second; the list keeps up with the server by itself within about five
  seconds.
- Up to 100 sites, 20 hostnames each, with names up to 80 characters, stay readable and usable.
- Everything Pages needs ships in its own package; nothing loads from another origin.

## Assumptions

- The node offers a Docker, this machine's or another's, that Pages may run one web server container on.
- Sites are static files; Pages serves them as they are and never changes them.
- The person's network resolves the hostnames they give (Pages doesn't run DNS).

## Out of scope

- HTTPS and certificates; access control on a site.
- Building sites (generators, uploads, editing files).
- DNS records for hostnames (the DNS app's job).
- More than one server, or a server per site.

## Open questions

- Which hosting a stock node offers: story 019 asks Pages to say when hosting isn't available, but not who turns it on
  or how. The product owner to decide.
- Whether a site's on/off belongs in a visible control in the list as well as the swipe (decision 005): settled by
  Judgement, untested with people.
- The search field sits on the grouped ground with Settings' spacing; whether it follows the shell's 10 pt / 20 pt
  placement exactly is the open question the style guide already lists for Chats and Assistants.

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- The house style: `packages/shell/STYLE-GUIDE.md`
