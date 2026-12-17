# Prototypes (Swift, the design's only image source)

Build the design as a Swift prototype people can run, then prove it. Every image in the design is rendered from that Swift file, never drawn, mocked up or captured from anything else. Produce a handover that says why, with evidence, and says plainly what wasn't tested.

The shipped app is a Framework7 web app (see the [house style](framework7-house-style.md)); the Swift prototype settles the design, and the handover maps it to Framework7 components. Don't prototype in Framework7 or HTML, and don't build design images from the web app.

## Rules

1. **Product design is separate from the implementation.** Don't read the app's `app/main.luau`, `app/public/`, or documents about the implementation to inform or judge the design, unless the user asks for research. A difference from the shipped app is not a defect. Tell every reviewer the same and name the folders to avoid.
2. **One Swift file.** `requirements/prototype/<Name>.swift` holds the engine, the views and the app, in SwiftUI with no packages. Build: `swiftc -parse-as-library -swift-version 5 -O <Name>.swift -o <out>`. Keep the engine (state and rules, no UI) separate from the views so it can be tested without a window. Put the build and run lines in the file's header comment.
3. **Every design image comes from the prototype.** Run `.claude/skills/neocloud-apps-skill/scripts/capture.sh` (it uses the prototype's `--render`). If an image is wrong, change the Swift and render again; never edit an image. Re-render all images after any change.
4. **Use the platform fully.** SwiftUI's own controls, system colours, system fonts, SF Symbols, `Grid` and the accessibility modifiers before custom drawing.
5. **Be honest about evidence.** Label each claim **Measured** (a self-test or script produced it), **Reviewed** (an independent reviewer found or confirmed it) or **Judgement** (reasoning, untested). The prototype runs as a macOS app, so say that iOS and iPadOS rendering, Dynamic Type, screen readers and hardware keyboards weren't tested unless they were. Don't invent user research.
6. **Don't trust your own first test.** Drive real input, not only the happy path. Synthetic key events go to the frontmost app, so confirm the prototype's window is in front first.
7. **Keep scratch out of the vault.** Binaries, raw screenshots and wrapper scripts go in the scratchpad.

## The prototype's hooks

| Argument | Does |
|---|---|
| `--selftest` | Runs the engine against every story criterion, prints `PASS`/`FAIL` lines and exits 0 or 1. No window. |
| `--render <png> --size WxH --appearance light\|dark --keys <keys>` | Draws the view at that size and appearance to a 2x PNG with `ImageRenderer`, the engine already fed `--keys`. No window. Exits. |
| `--keys <keys>` | In a live window, starts in the state those keys produce. |

The window's minimum size lives on the window, not the view, so a render below it shows what really happens.

## Process (Double Diamond)

1. **Discover.** Read the index, stories, decisions and NFRs. List who needs what, the context of use (sizes, input methods, appearances), conventions (Judgement) and constraints.
2. **Define.** 4 to 6 design principles, and testable success criteria tied to a story or NFR (target sizes, contrast, overflow, keyboard, minimum size).
3. **Develop.** For each real decision compare options against the criteria and record the verdict; mark which options were built and which were reasoned.
4. **Verify.** Self-test, live input, layout at every size, contrast computed from the real colours (text 4.5:1, large text and graphics 3:1, focus 3:1) in both appearances and every state. Record results in tables; correct earlier claims they contradict.
5. **Review independently.** Spawn a read-only design reviewer (`Agent` tool, model `opus`) with the files, not your conclusions. Tell it not to edit the vault or read the implementation, and to report prioritised findings with evidence. Record every finding with a disposition (fixed, corrected, out of scope, open, accepted with a reason). Verify a few findings yourself.
6. **Hand over.** Write the design page, render the images into `designs/images/`, link stories and decisions under `## Related`, run `check_links.py`, and copy unresolved product choices into the index's Open questions.

Images: `capture.sh <Name>.swift <vault>/designs/images <prefix>`, with `MAIN_KEYS` for the main state and `STATES="name:keys …"` for others. Default devices: iPhone 393×852, iPhone landscape 852×393, iPad mini 744×1133, iPad 11" 834×1194, iPad 13" 1032×1376, plus the minimum. Look at every image before embedding it.

## Handover (`designs/NNN-<name>.md`)

Front matter `type: design`, a `# Title`, then:

1. How it was designed and what the evidence is worth; state that the images are rendered from `prototype/<Name>.swift`.
2. Discover, 3. Define (principles, success criteria with measured results), 4. Develop (one table per decision).
5. The design: images across screens in light and dark, what changes per screen, what never changes, resizing behaviour, the minimum supported size, and a state table.
6. Verify, 7. External review (every finding and its disposition).
8. **Handoff specs for Framework7:** for each part of the screen, the Framework7 component that builds it (Panel, Navbar with left/title/right groups, Searchbar, List and its rows, Popover, Toolbar, Sheet), the house-style rules that apply, the responsive rules (Master-Detail breakpoint, panel breakpoint), and keyboard and assistive-technology behaviour.
9. Known limits and decisions needed from the product owner, with numbers.
10. `## Related`, last.
