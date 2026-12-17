# Notes, a NeoCloud app

A notes app on Framework7 Svelte with folders, pinned notes and search. Notes are stored in the app's own Postgres schema.
It registers with the [NeoCloud desktop](https://github.com/flying-dice/neocloud-apps) at `kv://apps/registry` when
the desktop is available. It can also run on its own.

## Install

In NeoCloud, use **Projects → Add from releases**. Choose GitHub, keep the default host, use app name `notes`, enter
`flying-dice/neocloud-notes`, and set the asset pattern to `notes-*.tar.gz`. The repository is public. Use a
NeoCloud build with support for [resource URIs](https://github.com/flying-dice/neoc/commit/c652650ae0ad04b4f53b92e7b239993484e1ecb4)
and accept the declared modules when installing the first release.

## Developing

Notes is a Svelte 5 and Vite app on Framework7 Svelte with the iOS theme, on the same pinned stack as the
NeoCloud desktop, whose versions are pinned in its [GitLab source](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps). Use Node.js 22. `bun run build`
writes the window to `app/public` (git-ignored): `index.html`, one module, one stylesheet with the Framework7 Icons font
inlined, and the licence `notices.txt` for every package the bundle carries.
`bun run dev` serves it with hot reload; set `NOTES_API_ORIGIN` to a running node to use its API.

```sh
bun install
bun run build
python3 -I scripts/check_links.py requirements
```

Open the app with `?demo=1` to try its sample notes without an API. The [requirements vault](requirements/index.md) includes the [Framework7 implementation](requirements/designs/004-framework7-ipados.md) and the earlier [OS 27 comparison](requirements/designs/003-os27-browser-alignment.md).

## Releasing

Push a version tag to GitHub. GitHub Actions validates the app archive and publishes
`notes-<version>.tar.gz` as a release asset. A tag such as `v1.2.0-rc.1` publishes a prerelease.

```sh
git tag v1.2.0
git push origin v1.2.0
```

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
