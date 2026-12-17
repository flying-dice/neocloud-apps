# NeoCloud Processes

Processes shows the real processes and resource use reported by this node’s operator-configured Linux provider. Search by process name or PID, sort the list, and inspect a process and its in-scope parent and children. This Machine shows the available processor count, load, memory and host facts. Process CPU readings are cumulative ticks. The current provider does not report utilization percentages, command lines, executable paths, swap, disk or network figures.

Terminate asks an operator-managed process to quit. Force Terminate sends the force-stop signal. Both require a separate confirmation that names the process and PID. The provider controls only its configured, controllable children and signals the exact held identity through a pidfd. An observation-only or unrelated process can be inspected when it is in scope.

## Operator configuration

Install the qualified Linux host provider on the same node, under its unprivileged account and bound to loopback. Use the qualified process-tree configuration and explicitly choose which provider-owned child processes can be ended. The provider’s qualified process routes, identity guarantees and test evidence are documented in the NeoCloud host slice. [Qualified host provider](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md)

Set these deployment secrets using the NeoCloud control API or its CLI, then load a new app revision so its VM sees the values.

| Secret | Value |
| --- | --- |
| `PROVIDER_URL` | The configured `http://127.0.0.1:<port>` address. |
| `PROVIDER_TOKEN` | The provider’s 64-character hexadecimal bearer. |

Approve the manifest grants for `neocloud:http`, `neocloud:env`, `@neoc/http` and the app registration URI `kv://apps/registry`. The HTTP grant permits outbound HTTP. The app constrains its upstream requests to the operator’s loopback URL, disables redirects and uses fixed provider routes.

Open the app under its trailing-slash mount URL over HTTPS or loopback. The provider credential stays with the deployment. Any client that can reach the app HTTP routes can use the operations the provider allows. Processes registers no dedicated agent tools. If a reading fails, use Retry. When a previous reading exists, the app keeps it visible and suspends ending controls until it can refresh.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
bun install --ignore-scripts
bun run build
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The window is a Svelte 5 app (`src/`) on Framework7 Svelte with the iOS theme, pinned exactly in the workspace root's `package.json` catalog ([design](requirements/designs/004-framework7.md)). `bun run build` bundles Framework7, its icon font and `notices.txt` locally and writes the release files to `app/public/`, which is not committed. `bun run dev` serves it with Vite; set `PROCESSES_API_ORIGIN` to an installed node to proxy `/api`.

The sealed Linux archive uses the published neoc CLI for runtime 0.4.0-alpha.2. Install it on a scratch NeoCloud node with the declared permissions before catalog registration. The public `GET /apps/processes/api/health` checks app loading.

[Requirements](requirements/index.md) · [Approved OS 27 design and implementation scope](requirements/designs/003-neocloud-migration.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
