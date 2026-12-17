# NeoCloud Services

Services shows the state of the background services an operator approves for this deployment. Search by service name or description, filter by state or automatic start, and open a row to see the available settings. An unreadable service appears with its own error. The No Service Manager screen gives the reason the provider or manager is unavailable. A stale list is labeled until it can refresh.

## Operator configuration

Install the [qualified host provider](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md) on the NeoCloud node, bind it to loopback, and configure `services.manager` and `services.allow`. The provider reads systemd on Linux or the Windows Service Control Manager through WSL interop. For SCM use exact service-name spelling, for example `EventLog`. The provider uses its current host identity and permissions. The app offers read-only access to those approved services. Program, arguments and other details absent from the provider response are marked Not Available.

Set these deployment secrets in NeoCloud and load a new app revision.

| Secret | Value |
| --- | --- |
| `PROVIDER_URL` | The configured `http://127.0.0.1:<port>` address. |
| `PROVIDER_TOKEN` | The provider’s 64-character hexadecimal bearer. |

Approve the manifest grants for `neocloud:http`, `neocloud:env`, `@neoc/http` and the app registration URI `kv://apps/registry`. The HTTP grant permits outbound HTTP. The app limits its provider requests to the configured loopback URL and disables redirects.

Open `/apps/services` or `/apps/services/` over HTTPS or loopback. The provider credential stays with the deployment.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The window is a Svelte 5 app (`src/`) on Framework7 Svelte with the iOS theme, pinned exactly in `package.json` to the Apps launcher's versions. Vite bundles Framework7, Framework7 Icons and Svelte, so the app loads nothing from a CDN. `bun run build` writes the release files to `app/public/`, which is not committed, including the inlined icon font and a `notices.txt` of the bundled packages' licences. The [Framework7 design note](requirements/designs/004-framework7-svelte.md) maps each part of the card to its control and lists the material differences. `bun run dev` serves it with Vite; set `SERVICES_API_ORIGIN` to an installed node to proxy `/api`.

The release workflow builds a source tarball and a sealed Linux archive with the pinned neoc 0.4.0-alpha.2 CLI. Install the archive on a scratch node with the declared permissions before catalog registration. The public `GET /apps/services/api/health` checks app loading.

[Requirements](requirements/index.md) · [Approved OS 27 design and Fleet release scope](requirements/designs/003-neocloud-migration.md) · [Framework7 Svelte](requirements/designs/004-framework7-svelte.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
