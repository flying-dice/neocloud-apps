# Keychain

Host credential interface. A credential adapter and owner authorization are required.

App id `keychain`, folder `apps/keychain`. The shared rules, commands, web UI stack and skills index are in the [root AGENTS.md](../../AGENTS.md); read it first.

- **Requirements:** start in [`requirements/index.md`](requirements/index.md).
- **Designs:** `requirements/designs/` (6 numbered notes, latest `006-liquid-glass-evidence.md`).
- **Manifest and backend:** `app/neocloud.json` and `app/main.luau`.
- **Check your work:** `bun run build`, then `bun run ci` in this folder before you push.
