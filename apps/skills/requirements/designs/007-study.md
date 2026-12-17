# Running and checking the Skills proposal

[Design and alternatives](005-glass.md) · [Session prompts](006-brief.md). **Simulator evidence only.** Full-resolution captures are GitLab project uploads so the text and Swift diff remains reviewable. No human sessions or product decision. See the Draft MR linked from [issue 4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/-/issues/4) for independent review, fixes and logs.

## Reproduce

Xcode 27.3 (27C47), XcodeGen 2.46.0, Swift 5 language mode, deployment 27.0. Single-scene iOS and iPadOS 27.2 simulators. Run from the repository root. The source is [here](../prototype/glass/project.yml). Native simulator tests and captures replace the process guide's desktop-only render hooks. Swift files are split by responsibility to keep review diffs manageable.

```sh
cd requirements/prototype/glass
xcodegen generate
xcodebuild -scheme SkillsStudy -destination 'platform=iOS Simulator,name=iPhone 17,OS=27.2' -parallel-testing-enabled NO test
xcodebuild -scheme SkillsStudy -destination 'platform=iOS Simulator,name=iPad mini (A20 Pro),OS=27.2' -parallel-testing-enabled NO test -only-testing:SkillsStudyUITests/BoundaryTests
open SkillsStudy.xcodeproj
```

Run SkillsStudy with no arguments for launch. Set scheme arguments for the other states. With the built app installed on a booted device, replace DEVICE with its UDID and repeat per appearance.

```sh
xcrun simctl ui DEVICE appearance dark
xcrun simctl launch --terminate-running-process DEVICE dev.vos.skills-study -reader
xcrun simctl io DEVICE screenshot reader.png
```

| Arguments | Evidence |
| --- | --- |
| Default, first save refused. Use `-no-refusal` to bypass it | [Library](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/9a9c9d59dca503fc185a361621df2ba4/launch.png) · [Collection](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/d8cf30ecdcd61111fdbfedbad869c26c/phone-collection.png) |
| `-reader` · iPhone 17, 402×874 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/66466c3e684f801c70076ace90f20a5f/reader-light.png) · [Dark](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/b04bc6e9ec65f2c83db30790365885e4/reader-dark.png) |
| `-reader` · iPad mini A20 Pro, 756×1158 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/9b3961956acea6dd2e33418fd87eac29/mini-light.png) · [Dark](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/273f94f411ad5aa3c25e8fbd50210e3d/mini-dark.png) |
| `-reader` · iPad Pro 11 M5, 834×1210 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/98ddab01fa840a4b95cebfe6298bd0d2/tablet-light.png) · [Dark](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/69a698f1f0b398ffad8f87ff01236a09/tablet-dark.png) |
| `-reader` · iPad Pro 13 M5, 1032×1376 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/47dd33ed2ec16a19869f2ebe0d51ecae/wide-light.png) · [Dark](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/ae0dbaa01c1e0f443212f94551ee09a6/wide-dark.png) |
| `-empty`, `-loading` (held), `-failed` | [Empty](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/120150b2d3770dee596e7a7ef62797cb/empty.png) · [Loading](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/9dddf8d7f1fd105daf164f3345671829/loading.png) · [Failure](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/caa8229e09b1ecba3ae9a986109471b0/failed.png). Try Again loads the default fixture. |
| `-reader -narrow`, `-reader -installed`, `-reader` at maximum text and increased contrast | [360×420 inset](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/7464d79c446b32ccb055457b63fd7555/narrow.png) · [Scrolled](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/114e6d01d3e561153c6e991405ad8f17/phone-scroll-first.png) · [Launcher stand-in](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/79c6dec1c0e5c3bb0fb6d3401ef2da65/installed.png) · [Accessibility XXXL](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/76c54c56c0ca1e190a9ec23f858da752/ax.png) |

## Measured

Build 0.1, 16 December 2026. The 13 model cases and four boundary cases passed on iPhone. The same four boundary cases passed on mini. Clear and Add Skill accepted both edge taps on each device, as did the 49 pt segments. Mini Add reported an inner height of 36 pt while accepting taps above and below that rectangle. On phone the reader Edit button also reported 36 pt after a 44 pt label. The first recovery test failed on that geometric assertion. The system More menu also missed the upper tap. A single toolbar group now hosts plain 44 pt actions and More opens a system action sheet. Both controls passed width checks and taps 21 pt above and below centre on the phone reader. The short source settled back at the top after a swipe. A separate 360×420 probe scrolled the header out of view and repeated both offsets. Each destructive choice still requires a separate named confirmation. See MR discussions for the exact retest and remaining risks.

### Separate test layers

- **StoreTests** runs in the test host. Exercise tag counts and order, description search within a tag, refused save then retry, replay with a changed payload, stale base revision, a second identity at the same revision, same-name file and skill replacements, blank and oversized content, tag changes, protected main file, quotes and line breaks. This model has no network or scheduler for multiple windows.
- **ScenarioUITests** drives release → “evidence” → release-check → checks.md → [Source](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/ebfc66d70b897ceb9db42eb539d2fce7/phone-source.png) → More → Copy. Open Edit, insert a long marker, save, compare every character after refusal, then retry. Check the new marker and selected mode. Cancel [file](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/85ba42a85792751fa86597caa1b2ca96/phone-file.png) and [whole skill](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/c0733ac8df8201eb9cecb7858d6397e0/phone-skill.png) removal separately. Copy writes real fixture text to the simulator pasteboard. The UI test checks feedback. It does not assert clipboard bytes. For rapid Save, use `-reader -no-refusal -inspect-sends` to expose the fixture’s send count to the test via the reader path. Check zero before editing and exactly one after double tapping Save and waiting for the editor to disappear. This counts calls before deduplication. Also exercise Command-S, Command-period, refusal through Preview, Try Again, installed menu and targets.
- **BoundaryTests** types “pub”, turns the device and finishes “lish” without touching the field. The result must exclude the other release skill. Submit then turn back. Check the keyboard stays closed and the query remains. In a separate run refuse a save, turn, resume typing, turn back, cancel and choose Keep Editing. The test pauses 900 ms for the view to settle. Also tap Preview, Source, Clear and Add Skill 21 pt above and below each centre. Check the resulting mode, rows and sheet after each tap.

| Input state | Phone | Mini |
| --- | --- | --- |
| Search in landscape | [Typing](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/74f5dedaf64abf5975e2522e2e3af785/phone-typing.png) | [Typing](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/3de336d71cc38ca516fb94d9a847d460/mini-typing.png) |
| Dismissed in portrait | [One result](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/7d90a17949d4ee2bf443954f9126b66d/phone-dismissed.png) | [One result](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/1a5c67d32a6a3eba89e59e712712290d/mini-dismissed.png) |
| Save refused | [Portrait](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/5c441468e4091bac7abd8b082656ca48/phone-refused.png) · [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/012cb14b86c2bbb52ff1e672e7fffe40/phone-refused-landscape.png) | [Portrait](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/ff7d76220dead8f8b210bb33ee40579f/mini-refused.png) · [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/a3acddd8e90ce7ea060064c7d920db1a/mini-refused-landscape.png) |
| Cancel edit | [Named draft](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/a5b8418298034630e24620c5c5974440/phone-discard.png) | [Named draft](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/6260681ab5469f21257a922a7e8fec72/mini-discard.png) |

### Reviewed changes

The first system split put both columns over the mini reader and omitted Library on the largest iPad. The proposal uses a separate NavigationStack per docked pane with a Library sheet at 700–899. It keeps 320 pt for the list at two panes, 240 and 300 for the first two at three. This changes the 1032 pt split from 198/260/574 to approximately 240/300/492 before dividers. It favours distinguishing descriptions at the expense of reading width. Keep the desktop proportions from the portfolio pending review.

The original mock launcher covered Back. It now uses a toolbar slot. The agent revision badge assumed unavailable tracking and was removed. An initial confirmation popover showed only Discard Changes. The alert makes Keep Editing explicit. In compact height while editing, hide the keyboard for Preview and counts. A system searchable field lost focus when remounted. Restoring it left the keyboard open after Return on both devices. The study uses a native TextField with explicit submit instead. Restoration still depends on 120 and 150 ms timing heuristics. Probe interrupted rotation and swipe dismissal on hardware.

An early keyboard check mistook the underlying reader for a dismissed editor. Requiring the editor itself to disappear confirmed Command-S and exposed a failure with Escape, even with an explicit handler. Command-period passed as a cancellation alternative. Escape remains open under story 006.

### Contrast and hit areas

Sampled the final full-size PNGs as sRGB. Compare the most common local fill with the strongest glyph pixel occurring at least four times, using relative luminance and the 0.05 offset. This estimates core ink, not the minimum over antialiasing or an animated backdrop.

| Sample | Light | Dark |
| --- | --- | --- |
| 13-inch selected count | black on #C6DFF8 · 15.31 | white on #001A2E · 17.69 |
| Selected description and metadata | black on #D1EAFF · 16.92 | white on #001A2E · 17.69 |
| Unselected description | #3D3D3D on white · 10.86 | #C2C2C2 on black · 11.79 |
| Search prompt | #3A3A3B on #F2F2F7 · 10.18 | #C9C9C9 on #1C1C1E · 10.27 |
| Phone body | 21 | 21 |
| Phone Edit | #0087FD on #FDFDFD · 3.51 | #13A4FF on #202020 · 6.04 |
| Phone title subtitle | #8A8A8E on white · 3.44 | #8D8D93 on black · 6.36 |
| Phone file checkmark | 3.15 | 5.26 |

**Judgement.** Light Edit and subtitle miss the small-text goal. The narrow scrolled reader gave the same 3.51 and 3.44 as the full phone. Propose testing a higher-contrast blue and primary subtitle ink in the shared frame before adoption. No shared tokens changed. The study uses system blue. A native prompt measured 1.70/2.48 and unselected light metadata 3.44. The study now uses 76% primary ink and a noninteractive prompt over the labelled field. The selection fill remains 18% accent.

**Observed limits.** The phone's landscape keyboard obscures the result until dismissal. The mini leaves one result visible. Compact-height writing leaves only a few lines. The narrow inset shows part of the file list before scrolling. At maximum type the metadata stacks vertically and Files moves below the fold. A decorative symbol exceeded its tile on the first pass. It now stops scaling at XXXL while text keeps growing. The [mock window menu](https://gitlab.beluga-sirius.ts.net/-/project/100/uploads/ac6dcebf06627e75a757f71639d8638e/phone-window.png) sits in the trailing group. It can open About. Minimise and Close are explicitly unavailable. This fixture cannot establish the host’s slot spacing.

### Scope and pending work

In-memory fixtures reset on launch. No host, persistence, agent delivery, reconnect, live save or identity contract. No renames. The reader deliberately studies one in-place file selector instead of separate navigation for each file. Metadata is a subset, file additions start empty, and the line-based preview implements headings and bullets. Code fences, tables, full Markdown and YAML, very large documents, exact typography substitutions, pinch zoom and arbitrary user-authored input remain outside the validated sample. Don't infer full story coverage.

Check VoiceOver reading and announcements, full keyboard traversal, physical input, Reduce Motion and Reduce Transparency, Dynamic Type across dialogs, hardware scroll edges, installed framing, real host and recovery semantics. Run [representative sessions](006-brief.md) and obtain the pending decisions. Automated checks cannot substitute for those steps.

## Related

[Handover](005-glass.md) · [Recovery](../stories/008-recover-from-a-failure.md) · [File editor](../stories/011-edit-a-file.md) · [Save explicitly](../decisions/003-save-explicitly.md)
