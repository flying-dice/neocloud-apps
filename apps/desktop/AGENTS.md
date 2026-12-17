# Apps

The NeoCloud desktop: every app that registers itself, in windows, iPadOS Stage Manager style.

App id `apps`, folder `apps/desktop`. The shared rules, commands, web UI stack and skills index are in the [root AGENTS.md](../../AGENTS.md); read it first.

This is the launcher: a Home Screen of the registered apps, each opened in a window. The [README](README.md) explains its layout.

- **Requirements:** start in [`requirements/index.md`](requirements/index.md).
- **Designs:** `requirements/designs/` and the portfolio notes in `design/` (`2026-12-12-portfolio-decisions.md` records why every app is Svelte on Framework7).
- **Manifest and backend:** `app/neocloud.json` and `app/main.luau`.
- **Check your work:** `bun run build`, then `bun run ci` in this folder before you push.
