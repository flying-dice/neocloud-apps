---
type: decision
decided_on: 2026-12-20
---

# Each setting is changed on its own page

Settings lists its two values, each a row with its value in grey and a chevron: "Port for Hostnames 80" and "Docker
This Machine" (or the other machine's address). Each opens its own page with Save in the bar, disabled until something
has changed and is valid. Going back discards what was typed, which is how a value is put back as it was. Save returns
to Settings, which shows the new value.

- **Port for Hostnames:** one field, checked as typed; a refusal replaces the footer in red and turns the field's name
  red, naming the site whose port it is.
- **Docker:** This Machine and Another Machine, the chosen one ticked; under Another Machine, the Address field. Returning
  to this machine's Docker is a tick and Save, with nothing to type.

## Rationale

The first design put the actions in the list: Save and "Revert to 80" under the port, Connect under the address. At
rest all three were dimmed, read as dead content, and put the page's commit actions in the list rather than the bar
(STYLE-GUIDE rule 4). Its Docker group was a checkmark choice with one option (This Machine) beside a bare field, so
after connecting to another machine no row was clearly the ticked one.

| Option | Verdict |
| --- | --- |
| A value row per setting, each opening a page with Save in the bar (built) | Chosen: iOS 18 Wi-Fi's Configure IP and Configure Proxy (a value with a chevron; a page of Automatic/Manual checkmarks with Manual's fields under it; Save in the bar, disabled until it changes). Judgement for the Wi-Fi pages themselves: the simulator has no Wi-Fi settings. **Measured** on iOS 18.6 for the parts it has: Settings' value rows and checkmark pages. |
| Inline fields with their actions in the list (the first build) | Rejected: rule 4, dimmed rows at rest, and no clear ticked row for another machine's Docker. |

No override of the style guide is left: the design page's "Where the design overrides the style guide: none known"
stands.

**Measured** (`settings`, `settings-port`, `settings-port-error`, `settings-docker`, `settings-docker-another`, both
devices): `settings-port` and `settings-docker` are reached by tapping the rows, Save is disabled at rest and on a
refused port, enabled once Another Machine has an address. `-selftest` checks the rules: nothing to save at rest, a
site's own port refused, going back discards, saving shows the new port, the page ticks the machine in use, and this
machine's Docker is chosen again with nothing typed.

## Related

- Story: [Set the port for hostnames](../stories/011-set-the-port-for-hostnames.md)
- Story: [Choose which Docker](../stories/012-choose-which-docker.md)
- Decision: [Pages follows iOS 18 Settings](003-pages-follows-settings.md)
- Decision: [On iPad, Log and Settings open beside the list](007-log-and-settings-open-beside-the-list.md)
- Design: [Pages](../designs/001-pages.md)
