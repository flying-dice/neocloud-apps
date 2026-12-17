# Requirements (the product vault)

Refine product briefs, feedback, or existing behaviour into user stories, non-functional requirements, UX design and decisions, as a linked Markdown vault in the app's repository (`requirements/`), or as a single page in Confluence or the conversation.

## Refine the input

1. Identify the intended users, their goals, and the problem the product should solve. Ground the vault in the brief, feedback, research, designs, or existing behaviour. Keep each page in the product space by describing observable behaviour, the user experience and product trade-offs. Keep implementation choices and test plans with the implementation.
2. Write one story per distinct outcome: "As a [role], I want [goal], so that [benefit]." Add concise acceptance criteria that describe what the user can observe when the story is complete. Use MoSCoW for Importance (`Must have`, `Should have`, `Could have`, `Won't have`) and `TBD` when priority is undecided.
3. Lead each design page that has no prototype with a UX mockup or a consumer-facing API proposal.
   - **Mockups** show the main interaction and any important alternate states.
   - **API proposals** show the public and private domain types, the methods and the event types, with example input, result and failure behaviour. A Markdown catalogue is enough; don't reach for a formal schema (OpenRPC, OpenAPI) unless a tool will consume it.
   - Support the asset with short captions or bullets, and link each story to the designs that support it.
   - For a UI this is a first sketch to settle intent; step 5 replaces it with the prototyped design.
4. Record settled product decisions with the choice, rationale, date when known, and affected pages. Put the rest on the index: objective, scope, assumptions, shared non-functional requirements and open questions. Write cross-cutting requirements as verifiable product expectations.
5. **Prototype the UI as the last design stage, before development.** When the product has a screen, follow [prototypes](prototypes.md) once the stories, decisions and index are settled enough to design against. A UI story isn't ready for development until its design page has been through that stage and its open decisions are recorded. Anything the prototype shows to be wrong goes back into the stories, decisions or index first. Products with no screen skip this and finish with an API proposal.

Write each acceptance criterion as one independently verifiable outcome, with a threshold or precondition when it decides what passes. Keep the set small, and put unsettled outcomes under Open Questions.

## Deliver the document

For a repository, `requirements/` is the vault root: plain Markdown that any editor or repository browser renders. Use the templates in `assets/vault/` and create pages only when there is content for them.

| Path in the vault | Template | Content |
| --- | --- | --- |
| `index.md` | `assets/vault/index.md.j2` | Status, product context, scope, shared NFRs, open questions, links grouped by page type |
| `stories/nnn-slug.md` | `assets/vault/story.md.j2` | One user story, its MoSCoW importance, acceptance criteria, links to designs |
| `designs/nnn-slug.md` | `assets/vault/design.md.j2` | A UX mockup or API proposal with concise notes (a UI's page is written by the prototype stage instead) |
| `decisions/nnn-slug.md` | `assets/vault/decision.md.j2` | One product choice, its rationale, the pages it affects |
| `prototype/<Name>.swift` | none | The single-file SwiftUI prototype, the only source of a UI design's images |
| `designs/images/` | none | Images the design pages show, rendered by the prototype |
| `design/<app>-comparison.md` (app repo) | none | A catalogue of differences from the real Apple app, with status per item (see the house style) |

Use a three-digit sort prefix and a descriptive lowercase slug (`001-renew-membership.md`); sequence each folder independently; keep filenames stable when titles change. Use relative Markdown links everywhere, never wikilinks or Obsidian embeds: `[Renewal flow](../designs/001-renewal-flow.md)`, `<img src="images/renewal-light.png" width="200" alt="…">`. Link to a heading with its GitHub slug (`[Verify](#verify)`). Close each page with `## Related` linking its stories, designs and decisions. After writing or moving pages run:

```sh
python3 -I .claude/skills/neocloud-apps-skill/scripts/check_links.py <vault>
```

and fix every broken link and wikilink it reports.

For Jinja2, index link groups and relation fields take lists of `page` and `title` records (`page` is the numbered filename without `.md`); `non_functional_requirements` is Markdown; `document_status` defaults to `DRAFT`; dates are `YYYY-MM-DD`.

For Confluence or an inline draft, use `assets/requirements.md.j2` as the single-page structure, with the primary mockup or API proposal first in Design.
