# Telemetry

Read app logs and inspect NeoCloud activity.

App id `telemetry`, folder `apps/telemetry`. The shared rules, commands, web UI stack and skills index are in the [root AGENTS.md](../../AGENTS.md); read it first.

- **Requirements:** start in [`requirements/index.md`](requirements/index.md).
- **Designs:** `requirements/designs/` (3 numbered notes, latest `003-framework7-svelte.md`).
- **Manifest and backend:** `app/neocloud.json` and `app/main.luau`.
- **Check your work:** `bun run build`, then `bun run ci` in this folder before you push.
