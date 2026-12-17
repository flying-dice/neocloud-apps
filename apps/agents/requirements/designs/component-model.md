# Agents component model

AgentTile draws the provider symbol in a registration row and the smaller author identity. RegistrationRow combines the tile with a named link, a middle-truncated address and an independent Info control. The sidebar owns selection, opens the real information sheet and passes its trigger for focus restoration.

[The registration checks](../../tests/ui/registration-row.spec.js) use a local example and a minimal dialog to verify the action targets, focus and complete accessible address from [story 020](../stories/020-manage-remote-registrations-in-fleet.md). The preview performs no registration, connection or chat operations.

## Directory

AgentDirectory combines registration rows, the wide Add Agent action and the chat list. The compact toolbar stays with Sidebar. A split view identifies the open registration or chat, and the Info control reflects the active sheet independently. A chat without its registration keeps its title and uses the removed-agent label.

The [directory scenarios](../../tests/ui/directory.spec.js) separate an empty chat list from an unavailable registry. The local fixtures exercise these controls without launching sessions or contacting an endpoint.

See the [Phase 2 layout and interaction checks](phase-2.md).
