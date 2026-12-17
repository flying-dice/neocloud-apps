# NeoCloud Skills

Skills keeps text bundles consisting of one protected SKILL.md and zero or more other text files. Read Markdown or source, browse or search by name and description within a tag, and save files individually. The read-only agent endpoints list and retrieve skill content.

## Run and build

```sh
neocloud dev app
```

The window is a Svelte 5 app (`src/`) on Framework7 Svelte with its iOS theme, with Framework7 Icons and Markdown-it bundled. The versions are pinned exactly in the workspace root's `package.json` catalog; see [Skills on Framework7 Svelte](requirements/designs/004-framework7-skills.md). The build writes `notices.txt` beside the bundle with the licence of every package whose code it carries. `bun run build` writes the release files to `app/public/`, which is not committed. `bun run dev` serves it with Vite; set `SKILLS_API_ORIGIN` to an installed node to proxy `/api`.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
```

Skills uses site-local PostgreSQL and the permissions declared in `app/neocloud.json`. The release workflow builds the NeoCloud source archive. To build a sealed Linux app with the published neoc 0.4.0-alpha.2 CLI, run:

```sh
neoc build --project app --target linux_x64 --out dist
```

Install the archive on a scratch NeoCloud node and grant its declared APIs, including `@neoc/yaml` for skill front matter. Skills supports both `/apps/skills` and `/apps/skills/`.

## Verify

```sh
python3 scripts/check_requirements.py requirements
node --test tests/unit/*.test.js
SKILLS_TEST_API=http://127.0.0.1:8080/apps/skills/api/ python3 -m unittest discover -s tests
```

Run against a disposable deployment. The API tests create and delete a skill and exercise independent file revisions, SKILL.md protections, path validation and read-only agent responses. See the [requirements vault](requirements/index.md) and the [approved iPhone and iPad baseline](requirements/approval/index.md).

## Component development

Use Node 22 and run `bun install` in this repository. Run `bun run storybook` to browse the local catalog on port 6006. Stories render the production Svelte components in an isolated Framework7 iOS frame with local fixtures. Keep credentials, network requests and service startup out of stories.

- Put single-purpose primitives in `src/components/atoms` and reusable compositions in `src/components/molecules`. Compose these into feature sections. Keep layout in templates and routing, service calls and state ownership in pages.
- Add deterministic examples in `stories` and interaction checks in `tests/ui`. Use stable semantic `data-testid` values on production controls. Scope repeated controls to a record, then assert accessible names, states and behavior. Avoid CSS selectors and position-dependent identifiers.
- Run `bun run ci:ui` to install Chromium and WebKit and test the static catalog at desktop and phone sizes. CI installs system libraries automatically. On fresh local Linux hosts first run `bunx playwright install-deps chromium webkit`. Use `bun run test:ui` for subsequent builds or `bun run test:ui:built -- --project=webkit` to debug an existing build. Set `STORY_PORT` to change the preview port.
- Run `bun run ci` for the complete repository checks, including the existing app-level tests. Storybook output stays under `build/storybook` outside the release assets.
