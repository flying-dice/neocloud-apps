# NeoCloud Pages

Publish operator-approved folders of static files through the node operator's Pages provider.

App id `pages`, folder `apps/pages`. The shared rules, commands, web UI stack and skills index are in the [root AGENTS.md](../../AGENTS.md); read it first.

- **Requirements:** start in [`requirements/index.md`](requirements/index.md).
- **Designs:** `requirements/designs/` (6 numbered notes, latest `006-glass.md`).
- **Manifest and backend:** `app/neocloud.json` and `app/main.luau`.
- **Check your work:** `bun run build`, then `bun run ci` in this folder before you push.
