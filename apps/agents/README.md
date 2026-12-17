# Agents for NeoCloud

Register, browse, edit and remove the non-secret details of a remote WebSocket agent. Registration stores a display name, a WebSocket URL without credentials, query or fragment, and an absolute work-folder reference in the appâ€™s own Postgres schema. The window shows the real registry and a disabled composer when no operator-approved provider exists. With a provider that offers chat ([NEOC-618](https://flying-dice.atlassian.net/browse/NEOC-618)) the same window shows the approved chat: the transcript, the agent's plan, permission requests answered in place, Working… and Stop. The browser tests prove that journey against a fixture provider.

This prerelease does not connect to the registered URL, launch programs or containers, persist agent tokens, start chats, or invoke tools. The current node has no operator-approved ACP provider, restricted program runner, isolated Docker runner, or host credential adapter. Adding a provider requires an operator-owned endpoint policy, caller identity and scoped approval handling.

## Access

Open Agents to view and edit the registry. Changes from the browser use the app’s own origin. The app stores registration metadata in its NeoCloud database.

## Verification and releases

The window is a Svelte 5 and Vite app on Framework7 Svelte with its iOS theme, as every NeoCloud app now is ([design note](requirements/designs/002-framework7-svelte.md)). `bun run build` bundles Framework7, its icon font and their licence notices into `app/public`, which is not committed.

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
bun install --ignore-scripts
bun run build
python3 scripts/package_release.py v0.1.0-preview.1 dist
python3 scripts/package_sealed.py v0.1.0-preview.1 dist --neoc /path/to/neoc
```

[Requirements](requirements/index.md) Â· [Approved OS 27 design and verification](requirements/designs/approved.md) Â· [GitHub releases](https://github.com/flying-dice/neocloud-agents/releases)

The sealed Linux archive uses the release neoc CLI for runtime 0.4.0-alpha.2. Install the archive from GitHub through the NeoCloud catalog to a scratch node first. `GET /apps/agents/api/health` reports whether the preview is loaded and labels readiness as partial.

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
