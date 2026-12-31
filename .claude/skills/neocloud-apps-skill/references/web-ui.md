# The web UI

Svelte 5 on `@neocloud/shell`, laid out as `apps/notes-svelte`, the reference app. The shell's elements are custom
elements in the house look; Svelte renders them from the app's state. The shell and its elements are documented in the
developer docs (`packages/docs`, `bun run docs` on port 6006), and the look in `packages/shell/STYLE-GUIDE.md`.

## The app's files

| File | What it holds |
| --- | --- |
| `package.json` | Dependency `@neocloud/shell`. Dev dependencies `@neocloud/kit`, `@neocloud/pwa`, `@neocloud/tooling`, `svelte`, `@sveltejs/vite-plugin-svelte`, `@sveltejs/ts-content-mapper`, `svelte-check`, `typescript`, `vite`, `@playwright/test`: `workspace:*` or `catalog:`, never a version. Scripts: `dev`, `build`, `check`, `icons`, `spec:extract`, `features:prototype`, `test:spec`, `test:spec:built` (as in `apps/chats`). Staging and deploying run from the root ([NeoCloud](neocloud.md#deploying)). |
| `vite.config.js` | `defineConfig(neocloudApp({ name, icons: new URL('./app-icon/', import.meta.url), plugins: [kit(), svelte()] }))`: `neocloudApp` from `@neocloud/pwa/vite` is the whole build (one bundle in `build/public/`, the manifest, icons and page head); `kit` from `@neocloud/kit/vite` keeps only the components and SF Symbols the source names (a symbol name that only arrives from the server needs `kit({ symbols: [...] })`). |
| `index.html` | A `<title>` and the module script. `@neocloud/pwa` writes the rest of the head; don't add tags. |
| `tsconfig.json` | Extends `../../packages/tooling/tsconfig.svelte.json` (as `apps/chats`), so `bun run check` type-checks it. |
| `src/main.ts` | `import '@neocloud/shell'`, then `mount(App, { target: document.body })`. |
| `src/App.svelte` | The screens: the shell's elements in markup, filled from the state. |
| `src/<app>.ts` | The state and its rules: one object, and plain functions that take a state and return the next. No DOM. |
| `src/api.ts` | The backend's routes as typed functions. |
| `app-icon/` | The icons, from `bun run icons` (`packages/pwa/app-icon.mjs` and an icon name it knows). |
| `tests/spec/`, `playwright.spec.config.js` | The UI spec and the features' web run (below). |
| `tests/features/` | The features: one `.feature` file per story, and the prototype's results (below). |
| `README.md` | What the app is, where the design is, each place the design overrides the style guide, and stories not built yet. |

Everything is bundled: nothing loads from a CDN or another origin.

## Screens follow the state

```svelte
<nc-app>
  <nc-stack onpop={(event) => set(poppedTo(state, event.detail.screen?.dataset.screen))}>
    <nc-screen title="Folders" data-screen="folders">
      <nc-bar-item system-item="compose" aria-label="New Note" onclick={() => set(compose(state))}></nc-bar-item>
      <nc-list>…</nc-list>
    </nc-screen>
    {#if state.folder}
      <nc-screen title={folderTitle(state)} data-screen="notes">…</nc-screen>
    {/if}
  </nc-stack>
</nc-app>
```

- A screen that appears is pushed; one that goes is popped. The back button and the edge swipe pop by themselves and
  fire `pop`: set the state to match.
- Booleans are present or absent: write `current={selected || undefined}`, not `current={selected}`.
- Sheets and alerts go in `nc-app`, beside the stack; the state says whether each is `presented`.
- An `[autofocus]` field is focused as its screen comes on top.

## The elements

**The shell** (`packages/shell/src/`, each element's comment lists its attributes): `nc-app` (the window: status bar,
keyboard, safe areas, appearance), `nc-stack` (`toolbar`: shows the screens' toolbar items), `nc-screen` (`title`,
`ground="grouped|plain"`, `tint-color`), `nc-bar-item` (`system-item`, `title`, `image`, `prominent`, `disabled`,
`placement="leading"`, or `"toolbar"` only for actions on a selection; with `nc-action` children it's a pull-down
menu; the first trailing item is the outermost), `nc-action` (`title`, `symbol`, `checked`, `destructive`, `single`,
`inline`, and `swipe="leading|trailing"` inside a row for swipe actions), `nc-search`
(`search` event with `{ text }`), `nc-list` (`appearance="insetGrouped"` by default, `grouped`, `plain`, `sidebar`),
`nc-section` (`header`, `footer`), `nc-row` (`text`, `subtitle`, `value`, `symbol` with an optional `tile` colour, or
`image`; `accessory="chevron|checkmark|detail|switch|none"` with `on` for a switch; `action`, `destructive`,
`disabled`, `current`; `select`, and `change` with `{ on }`), `nc-message-row`, `nc-section-index`, `nc-content` (a readable page on the plain
ground).

**The kit, where the shell has no element**, as the docs' patterns use them: `nc-sheet` (holding its own `nc-stack`),
`nc-alert-controller` with `nc-alert-action` (an alert, or `preferred-style="actionSheet"`),
`nc-content-unavailable-view` (an empty, loading or no-results state, as Patterns/Search and empty states), `nc-text-field`,
`nc-date-picker`, and `nc-split-view-controller` for the iPad (an `nc-stack` in each of the `primary`,
`supplementary` and `secondary` slots, and the phone's stack in `compact`; `split-style="tripleColumn"`).

## Building a screen from the prototype

1. Find the docs' pattern for it (`packages/docs/src/patterns/`): NotesApp (places › list › item), Lists, Detail,
   Search, Menus, RowActions (swipe actions, context menus), EditMode (selection), Modals (sheets, alerts, action
   sheets), SplitView (iPad columns), SettingsApp, ContactsApp, RemindersApp, MailApp.
2. Translate the SwiftUI with the docs' guide "Start here/Coming from SwiftUI" (`packages/docs/src/guides/`), which
   maps each view and modifier to its element. Screen anatomy and Composing lists say what goes where.
3. Where the prototype needs something no element or pattern gives: seek, don't add
   (`.claude/skills/neocloud-design-guide/`).

Don't style the elements' insides, wrap them in another kit, or copy one into the app. A change every app needs goes in
the shell or the kit.

## The UI spec

The web UI is checked against the prototype, screen by screen, in Playwright (`packages/tooling/prototype-spec`).

- `requirements/prototype/spec/screens.json` lists each screen: the prototype's launch arguments and taps, and the web
  steps (`click` by test id or role and name, `scrollTo`) to reach the same state; `"api": "fail"` for a failure state.
- `bun run spec:extract` opens each screen of the prototype in the Simulator and writes its controls and texts, with
  their frames, to `spec/<device>/<screen>.json` beside a screenshot.
- `tests/spec/fixtures.js` answers the API with the prototype's sample data, in the backend's shapes; writes succeed
  and change nothing. `tests/spec/prototype.spec.js` runs every screen (copy Chats').
- `playwright.spec.config.js` is `export default prototypeSpecConfig()` from `@neocloud/tooling/playwright`.
- `bun run test:spec` builds and checks; reports go to `build/spec/`. CI runs `bun run check` and `bun run test:spec`
  for every app in the `spec` job's matrix in `.gitlab-ci.yml`.

When the web UI needs a control the prototype lacks, add it to the prototype and extract again.

## The features

The UI spec checks how each screen looks; the features check that what a person does works. They are Gherkin
scenarios in `tests/features/<nnn>-<story>.feature`, one file per story, run on the prototype first and then on the web
app, with the same words (`packages/tooling/prototype-features`, as `apps/terminal`).

- Each scenario starts `Given the "<screen>" screen`, a screen of `screens.json`, and uses only the steps listed in
  `prototype-features/features.js`: tap, touch and hold, swipe left, type, I see, I don't see, `"<name>" shows "<text>"`
  and `"<name>" doesn't show "<text>"`. Names are what a person reads on screen. A step an app needs and the list lacks is added there, for every
  app, on both sides (`FeatureRunner.swift` and `featureStep`).
- The features name controls, so they sit with the tests, not the stories: a story stays free of interface, and its
  feature says how the design does it.
- `bun run features:prototype` plays every scenario on the prototype in the Simulator and writes
  `tests/features/prototype-results.json`. Commit it with the features: a scenario's result is kept against its exact
  words, and the web run refuses a scenario the prototype hasn't passed as written. The design leads; the build follows.
- `tests/spec/features.spec.js` runs them on the web build in the UI spec's Playwright run, with the same fixtures:
  one call to `featureTests` (`@neocloud/tooling/prototype-features/playwright`) saying how the fixtures answer a
  screen. The fixtures answer as the backend would to what a scenario does, and keep it: an echo for typed input, a new
  id for each new session, a session, folder or container gone once it's ended, deleted or removed.
- A scenario proves itself only by failing when the behaviour is broken: when adding one, check it fails against the
  fault it guards (Terminal's End Session scenarios fail against `main` before !26's fix).

## Checking it

- `bun run build` and `bun run check` pass; `bun run features:prototype` passes every scenario; `bun run test:spec`
  reports no failures.
- Run it live in Claude's Simulator panel on the iPhone 17 Pro (iOS 27) and the iPad, light and dark, through the
  screens the stories touch.
- Record the video demo for the merge request there (`xcrun simctl io <device> recordVideo --codec h264 <file>.mp4`):
  the change working on each device, orientation and appearance it touches. Upload it to the merge request and embed
  it under **Demo** in the description (AGENTS.md).
- Measure what you claim: drive the page with Playwright (scripts in the scratchpad) and read boxes and computed styles
  in light and dark, then look at the screenshot. Count `pageerror`s strictly; expected 4xx replies show as
  `Failed to load resource` and aren't failures.
- Report numbers ("10 pt below the bar, as rule 3 says"), not impressions.

## Comparing with the prototype and iOS 18

Beyond the spec's numbers, look. Put the web UI beside the prototype's baseline (`requirements/prototype/screens/`) and,
where it echoes one, the iOS 18 app (on the 18.6 simulator), at the same device, state and appearance. Catalogue every
difference (what, where, theirs, ours, status) in the merge request, and work through it biggest first: surfaces and
colour, then layout and spacing, then type, then details. Capture again after each batch. Judge with your eyes; don't
diff pixels.
