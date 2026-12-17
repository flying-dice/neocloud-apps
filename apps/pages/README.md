# NeoCloud Pages

Pages publishes operator-approved folders as read-only static sites. Open the Pages tile in the NeoCloud desktop or visit `/apps/pages/`. The workspace follows the [approved iPhone and iPad designs](requirements/approval/index.md).

Browse sites, filter by name or folder, publish a folder with its own port, or remove a site. The server status reports which sites are serving and explains when the provider cannot be reached. A failed refresh keeps the last known site list in view.

## Qualified hosting capability

Pages uses the [NeoCloud Alpha Pages provider](https://github.com/flying-dice/neoc/tree/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-pages). The node operator runs it beside NeoCloud, chooses the approved folders and ports, and configures these app secrets through NeoCloud:

| App secret | Value |
| --- | --- |
| `PAGES_AGENT_TOKEN_SHA256` | SHA-256 hex digest of the 64-character hexadecimal agent bearer |
| `PAGES_PROVIDER_URL` | The provider's `http://127.0.0.1:<port>` origin |
| `PAGES_PROVIDER_TOKEN` | The provider's bearer credential |

Deploy the sealed Linux x64 archive and grant only the modules it declares, including its native Hyper client. The node operator's provider owns Docker and filesystem access. It serves each approved folder on a loopback port on the NeoCloud node and leaves its files untouched when the site is removed. Open that address from the node itself. On a stock node without the provider the workspace opens and reports **Hosting unavailable**. Workspace writes require the `X-Workspace-Request: 1` header used by the browser.

The current provider supports list, add and remove. Edit, switches, hostnames, shared ports, choosing Docker from the workspace and in-app logs require additional provider support. Settings and Server Log describe this availability. The [requirements vault](requirements/index.md) includes the broader product design.

Agents use their configured bearer with `GET /api/sites`, `POST /api/sites` with `{name, folder, port}`, and `DELETE /api/sites/<id>` or `DELETE /api/sites?name=<name>` under the app mount. `GET /api/health` reports app and provider status without a credential.

## Develop and package

The workspace is a Svelte 5 app on Framework7 Svelte with the iOS theme, pinned exactly in `package.json` to the Apps launcher's versions ([design note](requirements/designs/003-framework7-svelte.md)). Its source is in `src/`; `bun install --ignore-scripts` and `bun run build` write the browser assets to `app/public/`, which the archive ships and Git ignores. Vite bundles Framework7, the Framework7 Icons font (inlined into the stylesheet) and Svelte, with a `notices.txt` naming each bundled package copy and its licence, so the browser loads everything from the same app mount and nothing from a CDN. `bun run dev` serves the source; set `PAGES_API_ORIGIN` to proxy `/api` to a running NeoCloud node.

The browser checks in `tests/browser/` also run the workspace against a fixture provider that can switch sites on and off, edit them and serve hostnames ([NEOC-615](https://flying-dice.atlassian.net/browse/NEOC-615)). The workspace shows those controls only when the provider lists them in `server.capabilities`, so the Alpha provider keeps its read-only status.

Build the sealed archive with the [NeoC Alpha.2 release](https://github.com/flying-dice/neoc/releases/tag/v0.4.0-alpha.2) and the pinned [Hyper Linux release](https://github.com/flying-dice/neoc-vnd-hyper/releases/tag/v0.1.0):

```sh
python3 scripts/package_sealed.py v0.1.0-alpha.2 dist \
  --neoc /path/to/neoc \
  --hyper /path/to/neoc-hyper-0.1.0-x86_64-unknown-linux-gnu.tar.gz
```

The packager checks Hyper's digest and verifies that the sealed archive contains the runtime files byte for byte. The release workflow builds that archive on pull requests and publishes the verified artifact on version tags.

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
