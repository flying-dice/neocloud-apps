---
type: requirements-index
status: "DRAFT"
---

# Containers product requirements

Containers lets a NeoCloud user look after the Docker their node gives them: see which containers run, read their
output, start, stop and change them, act on a Compose stack as one thing, and keep images, volumes and networks tidy. It
also keeps the person's own image recipes (an image name and its Dockerfile) and builds them. Agents can read the same
picture and restart services, and nothing more. It is for people running services on their node from a phone or a
tablet, often away from a terminal.

## Objective

A person can tell at a glance what is running on their Docker, find out why something misbehaves, and fix it (start,
stop, restart, change, remove) in a few steps, from a phone or a tablet, without a command line, and without being left
guessing when Docker refuses or can't be reached.

## Stories

- [Browse containers](stories/001-browse-containers.md)
- [Find a container](stories/002-find-a-container.md)
- [Read logs](stories/003-read-logs.md)
- [Inspect a container](stories/004-inspect-a-container.md)
- [Start, stop and restart a container](stories/005-start-stop-restart.md)
- [Manage a stack](stories/006-manage-a-stack.md)
- [Create a container](stories/007-create-a-container.md)
- [Edit a container](stories/008-edit-a-container.md)
- [Duplicate a container](stories/009-duplicate-a-container.md)
- [Remove a container](stories/010-remove-a-container.md)
- [Validate the container's settings](stories/011-validate-the-container-form.md)
- [Browse and pull images](stories/012-browse-and-pull-images.md)
- [Remove and prune images](stories/013-remove-and-prune-images.md)
- [Build images from recipes](stories/014-build-from-recipes.md)
- [Manage volumes](stories/015-manage-volumes.md)
- [Manage networks](stories/016-manage-networks.md)
- [Recover when Docker is unreachable](stories/017-docker-unreachable.md)
- [Choose another Docker](stories/018-choose-another-docker.md)
- [See why something failed](stories/019-see-failures.md)
- [Stay current with Docker](stories/020-stay-current.md)
- [Observe as an agent](stories/021-observe-as-an-agent.md)
- [Start, stop and restart as an agent](stories/022-control-as-an-agent.md)
- [Cancel a pull or a build](stories/023-cancel-a-pull-or-a-build.md)
- [Restart a stack as an agent](stories/024-agents-restart-a-stack.md)
- [Use Containers on a NeoCloud node](stories/025-use-containers-on-neocloud.md)

## Designs

- [Containers](designs/001-containers.md): the screens, from the SwiftUI prototype.
- [Containers API](designs/002-containers-api.md): the operations agents use.

## Decisions

- [Files is the model](decisions/001-files-is-the-model.md)
- [Containers, stacks and Docker's resources are places](decisions/002-places.md)
- [Failures are alerts with Docker's words](decisions/003-failures-are-alerts.md)
- [Start and stop from the list by a swipe or a hold](decisions/004-start-stop-from-the-list.md)
- [Removing asks, with the choices in the question](decisions/005-remove-asks.md)
- [Logs are a page of their own](decisions/006-logs-page.md)
- [Agents observe and restart, nothing more](decisions/007-agents-observe-and-restart.md)
- [A container reads as a card](decisions/008-container-card.md)
- [Results show where they happened](decisions/009-results-where-they-happen.md)
- [What the node's Docker doesn't share](decisions/010-what-isnt-shared.md)

## Non-functional requirements

- **Responsive:** an action the person takes (start, stop, open, narrow by typing) shows its effect, or that it is under
  way, within about a third of a second; Docker's own work may take longer, and says so while it does.
- **Loading:** while something loads, nothing stands in for it that then jumps: what arrives lands where the person
  expects it, and the person can tell what is still loading.
- **Sizes:** everything works on a phone 375 points wide and on a tablet, in portrait and landscape, and in a tablet
  window too narrow for two columns. Nothing is cut off or overlaps at those sizes, except a long name, which shortens in
  its middle and reads in full when opened.
- **Light and dark:** every screen reads in light and dark, following the system as it changes. Text meets 4.5:1
  contrast, large text and pictures 3:1.
- **Not by colour alone:** every state (a container's five, a failed build, a problem with a setting) can be told apart
  without seeing colour.
- **Keyboard and assistive technology:** everything can be reached and done with a keyboard alone, and with VoiceOver;
  when a layout changes size, focus stays on what the person was using, or moves to what stands in its place.
- **Targets:** everything the person touches is at least 44 points.
- **Connection:** when the node doesn't answer, the person is told, and can try again; nothing they typed is lost.

## Assumptions

- The node's Docker is reached through the operator-approved provider; what it allows may be less than all of Docker
  (story 025). Today's provider lists and inspects containers only: the other stories are the app's ambition.
- One person uses the app at a time; other changes come from Docker itself (story 020).
- Recipes are stored by the app, per person, not in Docker.

## Out of scope

- A shell inside a container, copying files in or out, and a container's resource graphs.
- Writing or editing a Compose file; stacks are acted on as Compose made them.
- Pushing images to a registry, or signing in to one.
- Swarm, services and Kubernetes.

## Open questions

- A setting the app can't show (a container on several networks, a device, a capability) is named before saving an
  edit (story 008). Which settings are named, and whether saving should be refused instead, is open.
- Whether a container's logs should offer earlier lines than the last 200 (story 003).
- Whether the house adopts a place's note under the search field (iOS 18 Files' Recently Deleted has one), for a
  prune's result and what the node doesn't share; proposed in decision 009, not used until decided.
- Whether the tablet's places column should stay open beside the list in landscape, as the phone's places are one step
  back (style guide rule 19 says hidden at rest; the design follows it).

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- [NeoCloud app migration (NEOC-580)](https://flying-dice.atlassian.net/browse/NEOC-580)
- House style: [packages/shell/STYLE-GUIDE.md](../../../packages/shell/STYLE-GUIDE.md)
