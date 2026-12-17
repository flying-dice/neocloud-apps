# Terminal for NeoCloud

Open a terminal on the node through its operator-installed PTY provider. Each Fleet window has its own session, with a dark terminal canvas, responsive touch keys and confirmations for a multiline paste or replacing a running shell.

## Operator configuration

Terminal opens directly. Once an operator installs and configures a loopback PTY provider, callers who can reach the app can use its HTTP routes. Configure the provider where callers are trusted to use the host account. Use a dedicated app origin if other apps on the NeoCloud node are untrusted. Terminal registers no agent tools or MCP operations.

| Secret | Value |
| --- | --- |
| PROVIDER_URL | Loopback address in the form http://127.0.0.1:PORT |
| PROVIDER_TOKEN | The operator-configured provider credential, 64 hexadecimal characters |

The operator chooses the fixed executable, starting directory and host account. The relay sends only its fixed session routes. It uses the provider credential server-side and binds each session to its browser window. Without a reachable provider the window shows the reason and offers Try Again.

The provider sets the session count, inactivity lease and output retention. Use a ring no larger than 128 KiB and support 2 KiB input chunks for this app relay. Fleet keeps up to 5,000 lines of scrollback in the open window. Input typed during a connection loss waits for reconnect, subject to a 1 MiB queue. If a write response is lost, the window reports that delivery is uncertain. Closing or reloading the window asks the provider to end its session. The provider lease handles cases where the close request cannot reach it.

## Verification and packaging

The window is a Svelte 5 and Vite app on Framework7 Svelte with its iOS theme, as every NeoCloud app now is, and xterm draws the terminal ([design note](requirements/designs/005-framework7-svelte.md)). `bun run build` bundles Framework7, xterm, the icon font and their licence notices into `app/public`, which is not committed. The release and browser jobs build them before packaging.

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
bun install --ignore-scripts
bun run build
python3 scripts/package_release.py v0.1.0-preview.1 dist
python3 scripts/package_sealed.py v0.1.0-preview.1 dist --neoc /path/to/neoc
```

The sealed Linux archive uses the published neoc CLI for runtime 0.4.0-alpha.2. Install it first on a scratch node with the manifest’s grants and the disposable operator PTY fixture.

[Requirements](requirements/index.md) · [Approved design and Fleet scope](requirements/designs/003-neocloud-migration.md)

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
