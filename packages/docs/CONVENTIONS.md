# Writing stories for the developer docs

The docs Storybook (`packages/docs`) shows how to build a NeoCloud app with `@neocloud/shell` (the `nc-*` elements),
`@neocloud/kit` (the `nc-*` elements) and `@neocloud/pwa`. Stories are lit-html, so their source is the markup an
app writes in any framework.

## Files

- One file per element: `src/kit/<atoms|molecules|organisms|templates>/<Name>.stories.js`, titled
  `NC Kit/<Atoms|Molecules|Organisms|Templates>/<Name>`, with `tags: ['autodocs']`.
- The JSDoc on `export default` is the docs page's description: what the element is (its UIKit name), when to use
  it in an app, and when to use a shell element instead (`nc-row` over a raw list cell, `nc-bar-item` over a raw bar
  button item, `nc-screen` over a raw view controller). Then a table of the attributes an app sets, and its events.
  Read the element's source (`packages/kit/src/components/<level>/<file>.ts`) for these; don't invent any.
- Name each story for what it shows (`Default`, `Disabled`, `WithMenu`, `Destructive`), with realistic NeoCloud content
  (notes, assistants, folders, servers), never lorem ipsum.

## Patterns

- A pattern (`src/patterns/<Name>.stories.js`, titled `Patterns/<What>`) is whole screens built with the shell first,
  then the kit. Its JSDoc says when to use it, compares it with the iOS 18 app it comes from and with the SwiftUI an
  iOS developer would write, gives the Svelte an app writes for anything that isn't markup, and names what isn't in
  the shell or kit yet, and where NeoCloud differs from iOS on purpose (the style guide's rules).
- An app's blueprint shared by several patterns goes in a module beside them (`notes-app.js`, `mail-app.js`): its sample
  data and the code an app writes for it. A story that shows a state a person reaches by a gesture (a swipe, a menu
  open) gets there in its `play` function, with a helper marked as for the stories only.

## Frames (src/frames.js)

No device frames, status bars, islands or home indicators: the app sits under the phone's own.

- `panel(content, { appearance, height, ground, padding, width, align })`: one component in a plain phone-width
  window, sized to its content, on the grey (grouped) or white (plain) ground. For atoms, molecules and most organisms.
- `screen(content, { appearance, idiom, width, height })` with `parameters: screenStory, globals: screenGlobals`: a
  whole screen. On the story's own canvas it is the app's window (`<nc-app>`) filling a 402 × 874 viewport; on a docs
  page it draws the same screens in a phone-sized window of its own, so it never covers the page (no `docs.story`
  settings needed). `idiom: 'pad', width: 1194, height: 834` for an iPad. `content` may be `(update) => template` for
  a live example that redraws on `update()`. For controllers and anything that is a screen.
- Always pass `appearance: appearanceOf(context)` so the toolbar's Light/Dark applies: `render: (args, context) => …`.

## Checking

Symbols must be ones the kit bundles: the checker reports any other as a warning. Build into your scratch folder (an
agent's session scratchpad, never the repo) and check every story in light and dark:

    bunx storybook build -o <scratch>/sb --quiet
    python3 -m http.server <port> --bind 127.0.0.1 -d <scratch>/sb &
    bun scripts/check-stories.mjs --url http://127.0.0.1:<port> --filter nc-kit-atoms --shots <scratch>/shots

Look at the screenshots too: a story that renders but looks wrong is not done.
