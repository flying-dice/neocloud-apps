# Keychain for NeoCloud

Keychain is a small Svelte 5 and Vite app on [Framework7](https://framework7.io/svelte/) with its iOS theme, like the other NeoCloud apps. It checks the node for credential access. If the check fails, Retry starts a fresh check. The current NeoCloud release reports that credential access is unavailable until an operator installs a host credential adapter and the owner authorizes it.

The window also carries the approved card's journey for a provider that reports credential access (`readiness: "ready"`, `credential_access: true` and the operations it offers in `capabilities`: `list`, `reveal`, `add`, `delete`): All Items and the accounts in use with counts, the item list with search, add, an item's detail and a password shown only when the person presses Show. Each control appears only when the provider offers its operation. The browser acceptance proves it against a fixture provider; the live wiring is tracked in [NEOC-616](https://flying-dice.atlassian.net/browse/NEOC-616).

The preview serves two read-only endpoints. `GET /apps/keychain/api/health` reports app health and partial readiness. `GET /apps/keychain/api/capabilities` reports the unavailable credential capability and its reason. Credential metadata and operations require the host adapter and owner authorization. The app requests `neocloud:http` and `kv://apps/registry` for its catalog entry.

## Verification and releases

Use Node 22. `bun run build` bundles the window with the pinned Framework7, Svelte and Framework7 Icons, and writes it with its stylesheet and `notices.txt` to `app/public` (generated, not committed). The source and sealed archives include those files. [Keychain on Svelte and Framework7](requirements/designs/003-framework7-port.md) describes the stack and the controls.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 -I scripts/check_links.py requirements
node --test tests/unit/*.test.js
python3 -m unittest discover -s tests
python3 scripts/package_release.py v0.1.0-f7.1 dist
python3 scripts/package_sealed.py v0.1.0-f7.1 dist --neoc /path/to/neoc
```

The sealed build uses the published Linux neoc v0.4.0-alpha.2 CLI. Install the archive from GitHub on a scratch NeoCloud node before registering it in the shared catalog.

[Requirements](requirements/index.md) · [Approved OS 27 design and verification](requirements/designs/approved.md) · [GitHub releases](https://github.com/flying-dice/neocloud-keychain/releases)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
