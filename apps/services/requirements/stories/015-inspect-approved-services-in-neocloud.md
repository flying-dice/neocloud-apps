---
type: story
importance: "Must have"
status: "VERIFIED"
---

# Inspect operator-approved services in NeoCloud

As a NeoCloud operator, I want to browse the background services approved for this deployment, so I can see what the attached service manager reports.

## Acceptance criteria

- Services reads the operator-approved set from the installed systemd or Windows SCM provider. An unreadable unit remains in All Services with the provider's reason and an Unknown state. A working manager with an empty approved set shows No Services.
- All Services, Running, Stopped, Failed and Start Automatically show their counts. Running includes Starting. Natural name order and case-insensitive search by name or description work within the selected filter without changing counts.
- The selected service opens a read-only Settings and Definition view. State always appears in words. Fields absent from the qualified provider response say Not Available. A unit no longer approved or individually unreadable reports the corresponding detail failure without hiding other services.
- A missing service manager shows No Service Manager and a reason. A failed refresh keeps the last good readings visible with a stale notice. Retry, a five-second refresh, and reconnect update the list and selected detail. Removing a selected unit from the returned list shows its removal in the inspector.
- The desktop shows filters, list and detail. Medium widths reveal filters through a button; below 700 pixels the app uses a stack with named Back controls. Selection survives resize and every enabled action works with keyboard and touch. Light and dark follow the device setting.
- Services opens the read-only inventory directly from its app URL. Missing or failed providers show a reason and a retry. Only the qualified read routes are available.

## Verification

The sealed Fleet build passed nine browser acceptance cases in Chromium and nine in WebKit against the qualified provider contract, before this update. Live checks used operator-approved Windows SCM services and a WSL host without a booted systemd, which verified the unavailable and retry states. Live unit readings on a machine with booted systemd remain unverified.

## Related

- [Approved Services NeoCloud design](../designs/003-neocloud-migration.md)
- [Filters, services, service](../decisions/005-filters-services-service-three-columns.md)
