---
type: decision
decided_on: 2026-12-20
---

# A refused or failed change is told in an alert

When a change is refused or fails, Services tells the person in an alert with a short title and one sentence, and the service shows what the machine has now. Nothing passes on its own.

## Rationale

The earlier design kept a banner on the service until dismissed. The house has no banners or toasts (style guide rule 18): results show where they happen, and an alert carries what the person must know. A refusal is that: the person asked for something and didn't get it. The alert keeps the typed values of a registration behind it, and the service's state (Failed after a failed start) is the lasting record. Judgement, following rule 18.

## Related

- Story: [Understand a refused or failed change](../stories/010-understand-a-refusal.md)
- Story: [Start, stop and restart a service](../stories/005-start-stop-restart.md)
- Design: [Services](../designs/001-services.md)
