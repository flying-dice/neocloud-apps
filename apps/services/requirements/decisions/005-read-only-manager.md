---
type: decision
decided_on: 2026-12-20
---

# A manager that only reports changes nothing, and says so once

Where the service manager only reports services (the operator-approved NeoCloud deployment today), Services shows everything it can read, offers no change, and says once, on the open service, that starting, stopping and changing services isn't available here.

## Rationale

The stories keep the full ambition (start, stop, change, register, unregister), while the deployment that exists only reads. Hiding the whole difference would leave people looking for controls; disabling every control without a word would look broken. So the action rows and Unregister are left out, the settings read as they are (shown, not changeable), New Service is unavailable, and one footer under the state says why. Judgement.

## Related

- Story: [Inspect services where changes aren't allowed](../stories/015-inspect-approved-services-in-neocloud.md)
- Design: [Services](../designs/001-services.md)
