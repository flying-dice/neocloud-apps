# DNS

DNS names and settings. The DNS server requires an operator-installed host adapter.

App id `dns`, folder `apps/dns`. The shared rules, commands, web UI stack and skills index are in the [root AGENTS.md](../../AGENTS.md); read it first.

- **Requirements:** start in [`requirements/index.md`](requirements/index.md).
- **Designs:** `requirements/designs/` (6 numbered notes, latest `006-liquid-glass-evidence.md`).
- **Manifest and backend:** `app/neocloud.json` and `app/main.luau`.
- **Check your work:** `bun run build`, then `bun run ci` in this folder before you push.
