# @neocloud/shell

The NeoCloud app shell: custom elements any framework renders (Svelte, React, Vue or none), on
`@neocloud/kit`'s UIKit elements. It is opinionated, as Framework7 is: one way to lay out an app, in the house look
(the iOS 12-style bar with small titles, grey inset groups, the system's light and dark). The rules, and why,
are in [STYLE-GUIDE.md](STYLE-GUIDE.md).

```html
<nc-app>                                         <!-- the window: fills the page; status bar, keyboard, safe areas -->
  <nc-stack>                                     <!-- add a screen to push it, take it away to pop it -->
    <nc-screen title="Folders">                  <!-- ground="grouped" (grey, the default) or "plain" (white) -->
      <nc-bar-item system-item="compose"></nc-bar-item>   <!-- the primary action: first, so outermost -->
      <nc-list>                                  <!-- appearance="insetGrouped" (default), grouped, plain, sidebar -->
        <nc-section header="iCloud">
          <nc-row text="Notes" symbol="folder" value="3" accessory="chevron"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
    <nc-screen title="Notes">
      <nc-bar-item image="ellipsis.circle">      <!-- with nc-action children it is a pull-down menu -->
        <nc-action title="Sort By" single><nc-action title="Title" checked></nc-action></nc-action>
      </nc-bar-item>
      <nc-search placeholder="Search"></nc-search>
      …
    </nc-screen>
  </nc-stack>
</nc-app>
```

Import it once (`import '@neocloud/shell'`) to register the elements. Each element's comment in `src/` describes its
attributes.

| Event | On | Detail |
| --- | --- | --- |
| `pop` | `nc-stack` | `{ screen }`: the screen now on top, after the back button or an edge swipe |
| `select` | `nc-row`, `nc-message-row`, `nc-action` | |
| `change` | `nc-row` with `accessory="switch"` | `{ on }` |
| `search` | `nc-search` | `{ text }` |
| `click` | `nc-bar-item` | |

## Screens follow the app's state

Render a screen when the state says it is open and the stack slides it in; stop rendering it and the stack slides it
out. The back button and the edge swipe slide the top screen out by themselves and fire `pop`: set the state to match
(the popped screen waits, hidden, until the framework removes it). An `[autofocus]` field in a screen is focused as
the screen comes on top, so a new note opens ready to type.

## The demos

`demo/notes.js` is one Notes app's data and rules: Folders on grey › a folder's notes › a note. Four apps build it,
each in its own framework, with the same elements and the same test:

| App | Framework | State |
| --- | --- | --- |
| `apps/notes-vanilla` | none: plain HTML | the markup in `index.html`, screens and rows as `<template>`s, a script that keeps the state and fills them in |
| `apps/notes-svelte` | Svelte 5 | `$state`, `{#if}` screens |
| `apps/notes-react` | React 19 | `useState`, conditional screens |
| `apps/notes-vue` | Vue 3 | `ref`, `v-if` screens (`isCustomElement` for `nc-` and `ui-`) |

Framework notes: Svelte and Vue set an attribute to the string "false", where the shell reads presence, so write
`checked={cond || undefined}`. React's `autoFocus` focuses on mount and sets no attribute, so set
`element.autofocus` from a ref.
