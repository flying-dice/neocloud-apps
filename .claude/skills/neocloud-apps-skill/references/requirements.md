# Requirements (the product vault)

An app's requirements are a linked Markdown vault in `apps/<name>/requirements/`: who the app is for, the stories, the
product decisions and the designs. They stay in the product space: what the person achieves, the experience and the
product trade-offs. Implementation choices and test plans stay with the implementation.

## The vault

| Path | Template | Content |
| --- | --- | --- |
| `index.md` | `assets/vault/index.md` | Status, overview, objective, the links to every page by type, shared non-functional requirements, assumptions, out of scope, open questions |
| `stories/nnn-slug.md` | `assets/vault/story.md` | One user story: importance, acceptance criteria, links to its designs |
| `decisions/nnn-slug.md` | `assets/vault/decision.md` | One settled product choice: the choice, why, when, the pages it affects |
| `designs/nnn-slug.md` | `assets/vault/design.md` | The design handover for a screen ([prototypes → handover](prototypes.md#the-handover-page)), or an API proposal |
| `prototype/` | none | The SwiftUI prototype: the only source of a design's images ([prototypes](prototypes.md)) |

Create a page only when there is something to put in it. Sequence each folder on its own with a three-digit prefix and
a lowercase slug (`001-browse-containers.md`); keep file names when titles change.

## The stories are ambitions, with no interface

The stories are the app's ambitions for its end state: everything the app should let a person achieve, whether or not
the backend can do it yet. A story describes what the person achieves, why it matters to them, and what they can tell
is true once they have. It never describes the interface. Leave out:

- screens, panes, sidebars, inspectors, tabs, sheets, alerts, banners, menus, toolbars;
- rows, switches, buttons, fields, spinners, skeletons, icons, colours;
- sizes, breakpoints, pixel widths, layouts, window shapes;
- frameworks, components, routes, storage and test plans.

Those are design decisions, made in the prototype and recorded in the design page or a decision. When an outcome seems
to need one ("the error is shown in a banner"), write the outcome ("the person can read Docker's own words for why it
failed, and copy them").

Before: "Each row has a switch that starts a stopped container and stops a running one, with no confirmation. While
Docker works on a container its switch is replaced by a spinner."

After: "Starting a stopped container, or stopping a running one, takes one step and asks nothing first." "While Docker
works on a container, the person can still tell which container it is and see that it is changing."

## Refining the input into the vault

1. **Who and why.** Identify the people the app is for, what they're trying to get done and the problem it solves,
   from the brief, feedback, research or the app as it is. Don't invent user research.
2. **Stories.** One per distinct outcome: "As a [role], I want [goal], so that [benefit]." Acceptance criteria are
   outcomes the person can observe, each verifiable on its own, with a threshold or precondition where it decides what
   passes ("within about a third of a second", "while the container is running"). Keep the set small. Importance is
   MoSCoW (`Must have`, `Should have`, `Could have`, `Won't have`), or `TBD` when undecided. Unsettled outcomes go under
   `## Open questions` in the story, or in the index.
3. **Index.** The objective, scope, assumptions, out of scope, and the shared non-functional requirements, each written
   as a verifiable product expectation (responsiveness, accessibility, light and dark, the sizes it must work at,
   offline behaviour). Open questions that cross stories go here.
4. **Decisions.** Record each settled product choice with the choice, its rationale, the date when known, and the pages
   it affects. A decision the product owner makes in conversation is recorded the same day.
5. **Designs.** A product with screens is designed in the SwiftUI prototype once the stories, index and decisions are
   settled enough to design against ([prototypes](prototypes.md)); its design page is the prototype's handover. A
   product with no screen, or an app's operations for agents and other apps, gets an **API proposal**: the domain types,
   the operations and their events, with an example input, result and failure for each. A Markdown catalogue is enough;
   no OpenAPI unless a tool consumes it. Keep agent operations narrow, and say what they never do.
6. **Back-propagate.** Anything the prototype shows to be wrong goes back into the stories, decisions or index first.

A story is ready to build once its design page has been through the prototype stage, the prototype satisfies its
acceptance criteria, and its open decisions are recorded. A story the backend can't serve yet stays in the vault and is
listed in the app's README as not built. Remove a story only when the product owner drops the outcome.

## Links

- Relative Markdown links everywhere, never wikilinks or Obsidian embeds: `[Browse containers](../stories/001-browse-containers.md)`,
  `<img src="../prototype/screens/iphone-list.png" width="200" alt="…">`. Link to a heading with its GitHub slug.
- Close every page with `## Related`, linking its stories, designs and decisions.
- After writing or moving pages, check the vault and fix everything it reports:

```sh
python3 -I .claude/skills/neocloud-apps-skill/scripts/check_links.py apps/<name>/requirements
```

## The vault on one page

To share the vault in one place, such as Confluence (the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)),
the vault is presented as one page with `assets/requirements-page.md`: overview, objective, assumptions, milestones,
the requirements table with acceptance criteria, non-functional requirements, out of scope, the design (its main images
first), decisions, open questions and links.
