# DNS for NeoCloud

Manage a real, durable list of DNS names and addresses and store port, upstream, and query logging preferences. The window searches records, shows other addresses, and supports deleting and undoing a record. Agents can list, add and remove records through `/api/agent/records`. Namespace storage is the app’s own Postgres schema.

This prerelease manages records and settings. It cannot answer DNS questions, run or recreate a Docker DNS service, retrieve its logs, or inspect image/host state. The current NeoCloud node offers no DNS or Docker adapter and gives app sandboxes no raw sockets. An operator-installed adapter must apply revisions to a real DNS service and report its status before server controls can be enabled.

## Access

Open DNS to view and edit saved records and settings. Anyone who can reach the app can use it. The agent records API exposes only its record operations.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The window is a Svelte 5 app (`src/`) on Framework7 Svelte with its iOS theme, pinned in `package.json` ([design note](requirements/designs/003-framework7-svelte.md)); `bun run build` writes the release files to `app/public/`, which is not committed. `bun run dev` serves it with Vite; set `DNS_API_ORIGIN` to an installed node to proxy `/api`.

[Requirements](requirements/index.md) · [Approved OS 27 design and verification](requirements/designs/approved.md) · [GitHub releases](https://github.com/flying-dice/neocloud-dns/releases)

The sealed Linux archive uses neoc 0.4.0-alpha.2. Install the archive from GitHub through the NeoCloud catalog to a scratch node first. `GET /apps/dns/api/health` reports whether the preview is loaded and labels readiness as partial.

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
