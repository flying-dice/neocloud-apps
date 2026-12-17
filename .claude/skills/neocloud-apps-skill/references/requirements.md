# Requirements (stories)

Each app's requirements are its user stories, in `requirements/stories/`, plus the SwiftUI prototype in `requirements/prototype/`.

## Write stories

1. Identify the intended users, their goals and the problem the product solves, from the brief, feedback, research or existing behaviour.
2. Write one story per distinct outcome: "As a [role], I want [goal], so that [benefit]." Add concise acceptance criteria that describe what the user can observe when the story is complete. Each criterion is one independently verifiable outcome, with a threshold or precondition where it decides what passes.
3. Describe observable behaviour and the user experience. Leave implementation choices and test plans out.
4. Mark importance with MoSCoW (`Must have`, `Should have`, `Could have`, `Won't have`), or `TBD` when undecided. List unsettled outcomes under Open Questions in the story.

## Files

`requirements/stories/nnn-slug.md`: a three-digit sort prefix and a descriptive lowercase slug (`001-renew-membership.md`). Keep filenames stable when titles change. Use relative Markdown links, never wikilinks.

A story with a screen is ready for development once the prototype (see [prototypes](prototypes.md)) satisfies its acceptance criteria.
