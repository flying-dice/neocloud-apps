# Telemetry for NeoCloud

Read real app logs through the node’s operator API. The default Logs view shows recent records with an Info severity threshold. Change the threshold, choose an app in Written By, or search the app name and message. Open a record to read its UTC timestamp, writer, node, revision and ID or copy the record as JSON.

## Operator access

On a protected node, serve Telemetry through an authenticated same-origin operator gateway. The gateway authorizes the browser session and supplies the node’s operator authorization server-side for GET `/api/apps` and GET `/api/apps/{name}/logs`. The node’s native operator API expects a bearer token, so visiting the app directly on a token-protected node leaves Logs unavailable. Telemetry uses the existing same-origin session and keeps no token in the page. The app needs the existing HTTP and launcher registration permissions.

Telemetry refreshes every five seconds while visible and keeps up to 300 records in page memory. NeoCloud controls how long the source records are retained. A temporary read failure shows a retry while accessible data stays available. When an app is removed or access is lost, Telemetry discards the affected records.

## Traces

The approved Trace route (trace list, timeline, failure card, step and log details, trace search and Show Trace from a log) is built and gated on the provider. Telemetry reads its own `api/health`; only a provider that reports `"traces": "operator-api"` is asked for GET `/api/traces?limit=100` and GET `/api/traces/{id}`, and only its log lines may carry `trace` and `span`. The published health response reports traces unavailable, so on NeoCloud today the Traces view says so ([decision 012](requirements/decisions/012-show-qualified-operator-logs.md)). Bounded trace reads are tracked under [NEOC-617](https://flying-dice.atlassian.net/browse/NEOC-617) and probes under [NEOC-613](https://flying-dice.atlassian.net/browse/NEOC-613). The browser suite proves the route against a capable fixture serving the approved card's traces.

The card's Try It row opens the sample probes ([story 013](requirements/stories/013-generate-sample-traces.md)): Probe, Failing Probe and Render Error, one at a time, each with its last result and Show Trace; Render Error asks first ([decision 009](requirements/decisions/009-ask-before-breaking-the-page.md)). Only a provider whose health also reports `"probes": "operator-api"` is asked to run one, with POST `api/probe` and `{ "fail": false | true }` (the private `_probe` of the [agent telemetry proposal](requirements/designs/001-agent-telemetry.md)); it answers `{ "units": 3, "trace": id }`, or 500 with `{ "error", "trace" }` when the probe fails on purpose. On NeoCloud today Try It says Probes Unavailable. The browser suite proves the probes against the capable fixture.

## Build and package

Telemetry is a Svelte 5 and Vite app on Framework7 Svelte with its iOS theme, as every NeoCloud app now is ([design note](requirements/designs/003-framework7-svelte.md)). Use Node.js 22; the exact versions are pinned in the workspace root's `package.json` catalog. Run `bun install --ignore-scripts --no-audit --no-fund` and `bun run build` to bundle the app, Framework7, its icon font and their third-party notices into `app/public` (not committed). `bun run dev` serves the source; set `TELEMETRY_API_ORIGIN` to proxy `/api` to a node or gateway. To build a source archive, run `python3 scripts/package_release.py v0.1.0 dist`. To seal an archive for Linux x64, run `python3 scripts/package_sealed.py v0.1.0 dist --neoc /path/to/neoc` with the Linux neoc v0.4.0-alpha.2 CLI pinned in the [release workflow](.github/workflows/release.yml).

- [Requirements](requirements/index.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
