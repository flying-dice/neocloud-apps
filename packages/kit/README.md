# @neocloud/kit

NeoCloud's component kit: [Lit](https://lit.dev) web components (`nc-*` custom elements, `NC*` classes) for screens, lists,
bars, menus, sheets and controls. Their behaviour is measured against iOS and iPadOS 18, but the names are NeoCloud's.
`<nc-button configuration="filled">` is `NCButton.Configuration.filled()`, `<nc-collection-view list-appearance="insetGrouped">`
is an inset-grouped list, `<nc-split-view-controller>` a split view. Apps normally build with `@neocloud/shell`'s
elements, which use these.

It is [uikit-lit](https://github.com/flying-dice/uikit-lit) at `21b8078` (2 December 2026), the last revision on the
iOS theme, before the Fleet theme. Only the kit (`src/`) is here. The probe, parity harness, boards, Storybook, examples
and scripts that measured it against real UIKit stay upstream.

## Use

```js
import '@neocloud/kit';                                   // defines every nc-* element
import { menu, action, NCCellAccessory } from '@neocloud/kit';
```

```html
<nc-window user-interface-idiom="pad">
  <nc-split-view-controller split-style="doubleColumn">
    <nc-navigation-controller slot="primary" prefers-large-titles>
      <nc-view-controller title="Settings">
        <nc-collection-view list-appearance="sidebar" scrolls="false">
          <nc-list-section>
            <nc-collection-view-list-cell text="General" image="gear" selected></nc-collection-view-list-cell>
          </nc-list-section>
        </nc-collection-view>
      </nc-view-controller>
    </nc-navigation-controller>
    <nc-navigation-controller slot="secondary">…</nc-navigation-controller>
  </nc-split-view-controller>
</nc-window>
```

- The exports are TypeScript source. The app's Vite build compiles them; the kit has no build step. The kit's
  `tsconfig.json` sets `useDefineForClassFields: false`, which Lit's reactive properties need.
- A `<nc-window>` with no `device`, directly in `<body>`, is the page's own window: it fills the viewport and follows
  `prefers-color-scheme`. Presented elements (sheets, alerts) go inside it.
- Fonts (`src/assets/fonts`, open fonts under the OFL) and symbols (`src/foundation/generated/symbols.ts`, open glyphs
  fitted to SF Symbols) are bundled. See `THIRD_PARTY_NOTICES.md`.
- From Svelte: Svelte sets a custom element's value as a property when the element has one, so an attribute the kit
  converts into an object (`configuration`, `accessories`) must be set with `setAttribute`:
  `{@attach attrs({ configuration: 'filled' })}` with `patterns/attrs.js`. An attribute starting with `on` is read as
  an event handler, so set `isOn` on a `nc-switch`, not `on`.

## Patterns

Chats and Assistants build their screens from the Svelte patterns below, each taken from an iOS 18 app. New apps use
`@neocloud/shell`'s elements instead (framework-neutral). Every kit component, every shell element and the patterns
that combine them are in the developer docs (`packages/docs`).

| Pattern | Taken from | Use it for |
| --- | --- | --- |
| `SplitView` | Settings, Mail, Notes on iPad | A sidebar beside the content, collapsing to one stack on a phone |
| `NavigationStack`, `Screen` | everywhere | A stack of screens (or one split-view column); a screen's bar items, large title, search, ground and toolbar |
| `Sheet` | Contacts' New Contact, Info | A modal sheet holding a stack of screens, dismissed cleanly from code or by a swipe |
| `GroupedList` | Settings, About, Keyboard, Contacts | Every list: icon-tile rows, values, switches, counts, plain lettered sections, stacked label/value fields, ⓘ, destructive rows |
| `AccountRow` | Settings | The large account row at the top of a list |
| `HeaderCard` | Settings › General | The card that opens a page: icon, name, what the page is for |
| `ProfileHeader` | Contacts | A record's header: picture or monogram, caption, name, quick actions |
| `FormList` | Contacts › Edit | Editing: text fields, repeating rows with ⊖ and ⊕ |
| `EmptyState` | everywhere | Empty, failed and loading screens |
| `ConfirmAlert` | everywhere | The question before something destructive |
| `NoticeAlert` | everywhere | An alert that only tells something, with OK |
| `SectionIndex` | Contacts | The A–Z letters down a lettered list's edge |
| `PinnedGrid` | Messages | Pinned conversations as large pictures above the list |
| `RecipientField` | Messages' New Message, Add Contact | The To: or Add: line with chips |
| `Composer`, `ConversationHeader`, `MessageBubble` | Messages | A conversation's composer, bar title and bubbles |
| `Markdown` | Notes, Messages | Text written in Markdown (`markdown.js` also strips it for previews) |

`GroupedList` rows also take `parts` (a name with the surname bold), `swipe` (leading and trailing swipe actions) and,
for `message` rows, `lines: 2`, `unread`, a chevron and `check` (Mail's selection circle). The list's own tap
selection is handed back to what the rows' `selected` says, so the app's data decides which row is open.
`Composer` dictates through the browser's speech recognition (`dictation.js`), shows `attachments` as chips and an
`error` line. `PinnedGrid` items take a long-press `menu`. The page's own `nc-window` follows `visualViewport`, so its
bars stay on screen above the keyboard (`--nc-window-height`). `Screen` bar items and `Composer`'s + take a `menu`
(`menus.js`), with submenus and checked choices.

```svelte
<script>
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
</script>

<NavigationStack>
  <Screen title="Settings" largeTitle search="Search">
    <GroupedList sections={[{ rows: [{ title: 'General', symbol: 'gear', tile: 'systemGray', accessory: 'chevron', onselect }] }]} />
  </Screen>
</NavigationStack>
```

`patterns/icon-tile.js` draws Settings icon tiles and monograms; `patterns/attrs.js` sets attributes the kit converts
(see above).
