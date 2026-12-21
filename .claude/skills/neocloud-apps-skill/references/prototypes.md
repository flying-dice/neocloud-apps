# Prototypes (SwiftUI, the design)

The design is a SwiftUI app for iPhone and iPad in `requirements/prototype/`, which people can run. It shows how each
story is achieved, in the house look, and it is what the web UI is built from and checked against. Every image of the
design comes from it. For the project itself (`project.yml`, `Sources/`, the bar's appearance, launch arguments and
`spec/`), copy `apps/assistants` (Contacts-style) or `apps/chats` (Messages-style, with the iPad's Notes layout); the
vault around it (index, decisions, designs, `screens/`) follows [requirements](requirements.md) and the handover below.

## Rules

1. **The design is separate from the implementation.** Don't read the app's `app/`, `src/` or documents about the
   implementation to inform or judge the design, unless the user asks for research. A difference from what ships today
   is not a defect. Tell every reviewer the same, naming the folders to avoid.
2. **Every design image comes from the prototype,** running on the simulator. If an image is wrong, change the Swift and
   capture again; never edit an image or draw one. Capture them all again after any change.
3. **The platform first.** SwiftUI's own controls, system colours and fonts, SF Symbols (only those the kit bundles, so
   the web UI can show them), `Grid` and the accessibility modifiers before custom drawing. No packages.
4. **Be honest about evidence.** Label each claim **Measured** (a test, a script or the simulator showed it),
   **Reviewed** (an independent reviewer found or confirmed it) or **Judgement** (reasoned, untested). Say plainly what
   wasn't tested (Dynamic Type, VoiceOver, hardware keyboards, a device not run). Don't invent user research.
5. **Don't trust your own first test.** Drive real input on the simulator, not only the happy path.
6. **Scratch stays out of the vault.** Build products, raw screenshots and scripts go in the scratchpad; only the chosen
   baselines go in `prototype/screens/`.

## The project

An xcodegen project for iOS and iPadOS 18.6:

```
requirements/prototype/
  project.yml                 the app target and its spec target
  Sources/                    the model (state and rules, no UI) apart from the views, and the app
  screens/                    the design's images: iPhone and iPad, light and dark, every state
  spec/screens.json           the screens the web UI is checked against
  spec/<device>/              each screen's extracted spec and screenshot (bun run spec:extract)
```

- `project.yml`: copy Assistants'. Rename the targets (`<Name>Prototype`, `<Name>PrototypeSpec`) and the bundle id
  (`dev.neocloud.<name>.prototype`). The spec target is a UI-testing bundle that compiles
  `packages/tooling/prototype-spec/SpecCapture.swift` and `packages/tooling/prototype-features/FeatureRunner.swift`. `TARGETED_DEVICE_FAMILY: "1,2"`. Put the build line in the
  file's header comment.
- Build: `xcodegen && xcodebuild -scheme <Name>Prototype -destination 'platform=iOS Simulator,name=iPhone 16 Pro,OS=18.6' -derivedDataPath build build`.
  `build/` is ignored (`.gitignore`).
- **The model is testable without a window:** the state and its rules in their own files, with no SwiftUI, so a test
  (or a `-selftest` launch argument that prints `PASS`/`FAIL` per story criterion and exits) can run every story's
  rules.
- **Sample data** rich enough for every story's states: empty, one, many, long names, failures. The same data is copied
  into the web UI's `tests/spec/fixtures.js`, in the API's shapes.
- **Launch arguments** open each state directly (`-agent 5`, `-edit`, `-failed`), so the baselines and the spec reach
  it without taps.

## The house look in SwiftUI

- **The bar:** set once in the app's `init` on `UINavigationBar.appearance()`: an opaque background of one fixed colour
  (`#F9F9F9` light, `#1C1C1E` dark), and a scroll-edge appearance with no shadow, so the bar ends cleanly at the top of
  the content. Titles `.inline`; no large titles. (`AgentsApp.swift` in Assistants.)
- **Search** sits on the page under the bar, not in the bar's drawer (`PageSearchBar` in Assistants'
  `AgentListView.swift`).
- **Lists:** `.insetGrouped` on the grouped ground for places and settings; plain for a page of text, a checklist or a
  list of people (style guide rule 10). Rows carry symbol, name, count and chevron, or a title over a grey second line
  (rule 11).
- **Actions** in the bar: the primary action is the outermost trailing item; ⋯ menus hold the rest (rule 4).
- **iPad:** `NavigationSplitView`, laid out as iPadOS Notes when the app has places, a list and items (rules 19 and 20;
  Chats' `AgentsApp.swift` and `SidebarView.swift`).
- **Feedback:** results show where they happen; alerts for what the person must know or decide; no toasts (rule 18).

## Process (Double Diamond)

1. **Discover.** Read the index, stories, decisions and non-functional requirements. List who needs what, the context
   of use (iPhone and iPad, portrait and landscape, touch and hardware keyboard, light and dark) and the constraints.
   Name the iOS 18 app the design is nearest to (Notes, Mail, Contacts, Reminders, Settings, Files) and the docs'
   pattern for each screen (`packages/docs/src/patterns/`).
2. **Define.** Four to six design principles, and testable success criteria, each tied to a story or a non-functional
   requirement: target sizes (44 pt), contrast, nothing cut off or overflowing, keyboard reach, the smallest size it
   must work at.
3. **Develop.** For each real decision, compare the options against the criteria and record the verdict in a table;
   mark which options were built and which only reasoned. Keep a one-line comment beside the view it shaped. Where the
   style guide decides, follow it; where it doesn't, do what iOS 18 does, shown on the 18.6 simulator.
4. **Verify.** Run the model's tests. Drive every story on the iPhone 16 Pro and iPad (7th generation) simulators on
   iOS 18.6, in light and dark, portrait and landscape. Compute contrast from the real colours in both appearances and
   every state (text 4.5:1, large text and graphics 3:1, focus 3:1). Record results in tables, and correct any earlier
   claim they contradict.
5. **Review independently.** Spawn a read-only design reviewer (`Agent` tool, model `opus`) with the vault, the
   prototype and the style guide, not your conclusions. Tell it not to edit anything or read the implementation, and to
   report prioritised findings with evidence. Record every finding with its disposition (fixed, corrected, out of
   scope, open, accepted with a reason), and check a few yourself.
6. **Capture.** Take the baselines into `screens/` (`xcrun simctl io <device> screenshot <png>`, named
   `<device>-<state>.png`, `-dark` for dark), and look at every one before using it. Then write `spec/screens.json` and
   run `bun run spec:extract`. Write the stories' features (`tests/features/`, [web UI → the features](web-ui.md#the-features))
   and run `bun run features:prototype` until the prototype passes every scenario.
7. **Hand over.** Write the design page, link its stories and decisions under `## Related`, run `check_links.py`, and
   copy unresolved product choices into the index's open questions.

## The handover page

`requirements/designs/nnn-<name>.md`, front matter `type: design` (template `assets/vault/design.md`):

1. How it was designed and what the evidence is worth; that the images are captured from the prototype.
2. Discover, 3. Define (principles, success criteria with measured results), 4. Develop (one table per decision).
5. The design: the images across screens in light and dark, what changes per screen, what never changes, iPhone and
   iPad layouts, the smallest supported size, and a table of states.
6. Verify, 7. Independent review (every finding and its disposition).
8. **Handoff to the web UI:** for each part of each screen, the shell element or kit element that builds it (`nc-screen`
   and its ground, `nc-bar-item` and its placement, `nc-search`, `nc-list` and its rows, `nc-sheet`,
   `nc-alert-controller`, `nc-split-view-controller`), the docs' pattern it follows, the style guide rules that apply
   and each place the design overrides one, and keyboard and assistive-technology behaviour.
9. Known limits, and decisions needed from the product owner, with numbers.
10. `## Related`, last.
