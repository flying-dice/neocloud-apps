# Prototypes (SwiftUI)

The design is a single SwiftUI prototype people can run: `requirements/prototype/<Name>.swift`. The shipped app is a Framework7 web app (see the [house style](framework7-house-style.md)); the prototype settles the design, and the web app implements it. Don't prototype in Framework7 or HTML.

## Rules

1. **Design is separate from the implementation.** Don't read the app's `app/main.luau`, `app/public/` or `src/` to inform or judge the design, unless asked for research. Tell every reviewer the same.
2. **One Swift file.** The engine (state and rules, no UI), the views and the app, in SwiftUI with no packages. Build: `swiftc -parse-as-library -swift-version 5 -O <Name>.swift -o <out>`. Keep the engine separate from the views so it can be tested without a window.
3. **Use the platform fully.** SwiftUI's own controls, system colours, system fonts, SF Symbols, `Grid` and the accessibility modifiers before custom drawing.
4. **Be honest about evidence.** Label each claim **Measured** (a self-test or script produced it), **Reviewed** (an independent reviewer found or confirmed it) or **Judgement** (reasoning, untested). The prototype runs as a macOS app, so say that iOS and iPadOS rendering, Dynamic Type, screen readers and hardware keyboards were not tested.
5. **Don't trust your own first test.** Drive real input, not only the happy path.
6. **Keep scratch out of the repo.** Binaries, screenshots and wrapper scripts go in the scratchpad.

## Hooks

| Argument | Does |
|---|---|
| `--selftest` | Runs the engine against every story criterion, prints `PASS`/`FAIL` lines and exits 0 or 1. No window. |
| `--render <png> --size WxH --appearance light\|dark --keys <keys>` | Draws the view at that size and appearance to a 2x PNG with `ImageRenderer`, the engine already fed `--keys`. No window. Exits. |
| `--keys <keys>` | In a live window, starts in the state those keys produce. |

## Process

1. **Discover.** Read the stories. List who needs what, the context of use (sizes, input methods, appearances) and constraints.
2. **Define.** Four to six design principles and testable success criteria tied to a story (target sizes, contrast, overflow, keyboard, minimum size).
3. **Develop.** For each real decision compare options against the criteria and keep the verdict as a comment in the prototype.
4. **Verify.** Self-test, live input, layout at every size, and contrast computed from the real colours (text 4.5:1, large text and graphics 3:1, focus 3:1) in both appearances and every state.
5. **Review independently.** Give a read-only reviewer the files, not your conclusions; tell it not to read the implementation. Resolve each finding in the prototype.
