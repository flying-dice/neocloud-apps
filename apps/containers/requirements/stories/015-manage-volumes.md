---
type: story
importance: "Should have"
---

# Manage volumes

As a person keeping data, I want to see, create and remove volumes, so that I know what holds my data.

## Acceptance criteria

- The person can see each volume with its driver, when it was created and how many containers use it.
- For a volume, the person can read where its data is kept and which containers use it.
- A new volume takes an optional name, a driver and labels; with no name, Docker makes one up.
- Removing a volume asks first and says its data is deleted; a volume in use is refused, naming the containers.
- Removing the unused volumes asks first, naming which will go, and afterwards says how many were removed.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Removing asks, with the choices in the question](../decisions/005-remove-asks.md)
- Decision: [Results show where they happened](../decisions/009-results-where-they-happen.md)
