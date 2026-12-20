# Skills

Read, write and organise the skills NeoCloud's agents can be given: each a SKILL.md of instructions and the files it
refers to.

App id `skills`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault. Start at [`requirements/index.md`](requirements/index.md): the stories, the decisions and
  the [design](requirements/designs/001-skills.md).
- `requirements/prototype/`: the SwiftUI prototype, the design (`xcodegen` there, then build `SkillsPrototype`;
  `-selftest` checks the model's rules). `bun run spec:extract -- --udid <simulator>` writes its spec and screenshots
  to `requirements/prototype/spec/<device>/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. `bun run dev` serves it.

## Where the design departs from the house style

- On iPad, a file's page keeps Edit as its outermost action; Add Skill stays on the skill's own page and on "No Skill
  Open" (rule 20 applies to the item, not to a page inside it).
- The editor's line and character count sits at its foot as plain text on the page's ground, not in a toolbar.
