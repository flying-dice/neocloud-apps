---
type: story
importance: "Must have"
---

# Understand a refused or failed change

As a person whose change didn't work, I want to know why and whether anything changed, so that I can fix it or try another way.

## Acceptance criteria

- A refused change leaves the service exactly as it was, and the person sees it as it is.
- The person is told what happened in a short title (Not Allowed, Didn't Work, Not Supported, Check the Details, Service Not Found) and one sentence, and must acknowledge it.
- A refusal for lack of administrator rights says that Services doesn't raise rights on its own and that nothing was changed.
- A change made in several steps that stopped part-way says that part of it may already have been made, and the service shows what the machine has now.
- A refused registration keeps every typed value.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Refusals are told, not passing](../decisions/003-refusals-are-told.md)
