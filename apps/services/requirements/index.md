---
type: requirements-index
status: "DRAFT"
---

# Services product requirements

Services shows the background services of the machine NeoCloud is attached to (systemd units, or Windows services),
what each is doing and what it runs, and lets a person start, stop, restart, tune, register and unregister them. It is
for the person who runs the machine, and for the agents that help them, which may only read.

## Objective

A person can tell at a glance what is running on the machine and what has failed, read exactly what any service runs,
and put it right without a terminal, while never being shown a secret or offered a change the machine won't make.

## Stories

- [Browse services](stories/001-browse-services.md)
- [Narrow the list by state](stories/002-filter-by-state.md)
- [Find a service](stories/003-find-a-service.md)
- [Read a service](stories/004-read-a-service.md)
- [Start, stop and restart a service](stories/005-start-stop-restart.md)
- [Change a service's settings](stories/006-change-settings.md)
- [Register a service](stories/007-register-a-service.md)
- [Keep or discard an unfinished registration](stories/008-keep-or-discard-a-registration.md)
- [Unregister a service](stories/009-unregister-a-service.md)
- [Understand a refused or failed change](stories/010-understand-a-refusal.md)
- [See changes made elsewhere](stories/011-see-changes-made-elsewhere.md)
- [Recover when nothing loads](stories/012-recover-when-nothing-loads.md)
- [List services as an agent](stories/013-list-services-as-an-agent.md)
- [Use Services at any size](stories/014-use-in-a-narrow-window.md)
- [Inspect services where changes aren't allowed](stories/015-inspect-approved-services-in-neocloud.md)

## Designs

- [Services](designs/001-services.md): the SwiftUI prototype's handover, iPhone and iPad, light and dark.

## Decisions

- [Services follows iOS 18 Settings, laid out as iPadOS Notes](decisions/001-nearest-app-settings.md)
- [Environment values are never shown](decisions/002-environment-names-only.md)
- [A refused or failed change is told in an alert](decisions/003-refusals-are-told.md)
- [The open service stays listed after a change](decisions/004-open-service-stays-listed.md)
- [A manager that only reports changes nothing, and says so once](decisions/005-read-only-manager.md)
- [Questions before losing work follow iOS 18 Contacts](decisions/006-questions-follow-contacts.md)

## Non-functional requirements

- **Responsive.** Narrowing, searching and opening a service answer within about a third of a second with 500 services.
- **Fresh.** What is shown is never more than about five seconds behind the machine while it answers; when it stops
  answering, the person can tell how old the readings are.
- **Honest about state.** A state is always given in words, never by colour or symbol alone; nothing claims a change
  happened before the machine says so.
- **No secrets.** Environment values never reach the screen or an agent.
- **Sizes.** Every story works on an iPhone held upright (402 by 874 points), an iPad (7th generation) upright and
  sideways, and a window 360 by 420 points.
- **Light and dark** follow the device's setting, live.
- **Accessible.** Every control can be reached and named by VoiceOver and a hardware keyboard; touch targets are at least
  44 points; text meets 4.5:1 contrast where the platform's colours allow (see the design's limits).

## Assumptions

- The machine's service manager is systemd or the Windows Service Control Manager, reached through NeoCloud's
  `service_manager` module.
- Changing a service needs rights the person may not have; Services never raises them on its own.
- The NeoCloud deployment today only reports services (story 015); the change stories stand as the app's ambition.

## Out of scope

- Reading a service's log output.
- Editing a service's program, arguments, working directory, environment or account after it is registered.
- Services on other machines than the attached one.

## Open questions

- When the deployment's service manager can change services, which changes the operator approves (all of stories 005 to
  009, or only start, stop and restart).
- Whether an agent may ever start or stop a service with the person's approval (story 013 says never, today).
- For the product owner: a form's pop-up choice shows its value in grey (SwiftUI Form's default picker, iOS 18 Calendar's
  Repeat), not the tint. Services now follows Assistants' Kind; settle it once for every app rather than per app.

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- [NeoCloud app migration (NEOC-580)](https://flying-dice.atlassian.net/browse/NEOC-580)
