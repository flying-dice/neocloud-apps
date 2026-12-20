---
type: story
importance: "Must have"
---

# Inspect services where changes aren't allowed

As a NeoCloud operator on a deployment whose service manager only reports, I want to browse and read every approved service and be told that changes aren't available here, so that I can see what the attached service manager reports without wondering why nothing can be changed.

## Acceptance criteria

- Everything in [Browse services](001-browse-services.md), [Narrow the list by state](002-filter-by-state.md), [Find a service](003-find-a-service.md), [Read a service](004-read-a-service.md), [See changes made elsewhere](011-see-changes-made-elsewhere.md) and [Recover when nothing loads](012-recover-when-nothing-loads.md) works.
- The person is told once, on the service, that this machine's service manager only reports services, so starting, stopping and changing them isn't available here.
- Nothing offers a change that can't be made: no service can be started, stopped, restarted, changed, registered or unregistered, and the settings read as they are.
- A service that is no longer approved, or can't be read, says why without hiding the others.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [A manager that only reports changes nothing](../decisions/005-read-only-manager.md)
