---
type: design
status: "PROPOSED"
---

# Services · Simulator record

[Decisions](005-glass.md) · [Participant brief](006-brief.md)

## Replay

Xcode 27.3 (27C47), XcodeGen 2.46.0, Swift 5 language mode, iOS 27.3 SDK and 27.2 simulator runtime. The study is a disposable, single-scene app. The built manifest disables multiple scenes. No provider, account or live machine is needed. Use XcodeGen and XCTest in place of the older macOS single-file render hook for this iOS study.

```sh
cd requirements/glass
xcodegen generate
xcodebuild -scheme ServicesStudy -destination 'platform=iOS Simulator,name=iPhone 17,OS=27.2' -parallel-testing-enabled NO test
```

Then select iPad mini (A20 Pro) and run `UITests/Flows/testMini`. On iPad Pro 13-inch (M5) run `testRemoval` and `testSlow`. Run serially. Width guards skip inapplicable tests. XCTest retains screenshots. Open ServicesStudy.xcodeproj to launch individual states. Use normal type and portrait unless specified. Launch arguments are space-separated. Each launch resets the inventory. Read delays are simulated. The change after Refresh models new information from outside the app.

## Measured windows

| Device · portrait points | Light | Dark |
|---|---|---|
| iPhone 17 · 402 × 874 | [All](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/3ff9debfba02e0b441ec287d360daccb/phone-light.png) | [All](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/0df2a3dc878f617481081ff67bbc06df/phone-dark.png) |
| iPad mini · 744 × 1133 | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/a7c21f3bf234314974d8f3e9740b6034/mini-light.png) | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/540c5705ffcf2b13e8235f23cc73632d/mini-dark.png) |
| iPad Pro 11 · 834 × 1210 | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/997c5741f41ce56f3d777f04f1a5c9c5/pro-light.png) | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/32ed4e89bd2ce4cd295cd53acf44fb75/pro-dark.png) |
| iPad Pro 13 · 1032 × 1376 | [Three panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/e41b0ded7bd4441de6dda8a0512b919d/large-light.png) | [Three panes](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/aeca160d261ddac87a674c3735fc827a/large-dark.png) |

At normal type, compare [360 × 420](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/65a20162bb73d85292f59006ec85558c/svc-narrow.png), [700](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/d54022bbdae76c676b831f22da0b978d/breakpoint700.png), [900](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/97794e457b0e876ecdbc85b3344097d8/breakpoint900.png), [mini landscape](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/5c39706ef473345f328a01093a7d9a35/svc-miniWide.png) and [phone landscape](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/240cd8a0f88897a11c38ede030bc40d3/svc-landscape.png). The smaller windows are constrained study frames inside the simulator. They are not Stage Manager tests. The two-pane list uses 42% with a 320-point floor, and the drawer is 320 instead of the current 280. In three panes the sidebar and list use 225 and 335 parts of 1032 with minimums of 250 and 320. At 1032 this adds 25 points to the sidebar at the inspector's expense. Breakpoints scale with Dynamic Type. All changes are proposals.

| Launch or action | Expected distinction and captured result |
|---|---|
| `-loading`, `-empty`, `-emptyFilter` | [Waiting](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/8fa8ef406a484a2c84505f4edb1dab75/loading.png), [no approved units](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/9d987ddfc53ea949ba70326109af7198/empty.png), [none failed](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/b6d0e64d8ccdc997bce5321817fab17c/emptyFilter.png). The loading flag holds the first reply for an hour. |
| `-failed`, Try Again twice quickly | [First read failed](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/8a8579189972ef0e03711bb96b5f5647/svc-failed.png) then [inventory](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/fef0d161c6d8e48c531998cc355cccce/svc-recovered.png). |
| `-unavailable`, retry | [No Service Manager](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/708da29e2f831b0da9118ee4ad7446f3/svc-unavailable.png) persists. |
| `-stale`, Refresh | [Last reading and retry](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/54ff06b34784e50e64ce14ce54784321/svc-stale.png) remain together. Retry recovers. |
| `-installed`, open window menu | [Reserved slot](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/04b9a1baff61ebf616e4b873c314bbbb/svc-frame.png), [menu](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/336dd39276078263d2878f0c943ba531/svc-menu.png). About opens and closes. The launcher is simulated. |
| `-long`, scroll down | [Long-name scroll edge](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/30cc15cfc1d1df2586d5d0fb7e96c906/svc-edge.png). |
| `-removed`, two separate reads | [Inspector reports removal](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/1e3742856636fb4304eaabe2fa954700/svc-removed.png), [reused display name](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/bb9a860d34c0aa02490bce8da9dd0aae/svc-replaced.png). |
| `-slow`, switch and return | [Three-second list and two-second detail delay](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/54d873b4c69e95453ff3c5b344322b72/svc-resumed.png). |

## Reviewed interactions

[Results with control frames and automated audit](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/832a49094dfc516676bcadca774bf7cf/Services-tests.txt) · [Interaction source](../glass/UITests/Flows.swift) · [Model checks](../glass/Tests/ModelTests.swift)

- Start on the list. Go Back to [Filters](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/9ff1508d33a69a247872a1e3ee2a0e1f/svc-filters.png), select Running and type BUILD. The [description match](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/1c27034e972172a2a373047858b5d2f5/svc-search.png) includes Starting. Open [cache-relay](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/80b5aca3648629efcb1c6d5c6ede5a07/svc-detail.png), double-tap refresh and observe [Running](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/f5aab6f230d75c0560dbb8c0f77d3959/svc-updated.png). Back retains selection and text. Clear, type none and check [no match](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/50c19fe3303f1c3d81df7909c4e55457/svc-miss.png). Clearing again restores the group of four. Open [cert-renewer](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/2bbbbc9016803b0eea0f80ce55eafa46/svc-unknown.png) from All to see the unreadable unit.
- ⌘2, ⌘F, type build, ⌘R. Assert the excluded row is absent, the field value is correct and [Running](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/64743c53afad20fcbacc3e95f5412817/svc-keyboard.png) replaces Starting. No touch fallback. Turn after typing bui and [finish typing](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/7d32900e0b5e33f9c4ed13210cb02cd6/svc-turn.png) without a second tap. Open the result and [return upright](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/50cda6a85fc59259c209795cfe232357/svc-rotated.png). The keyboard leaves little exposed list height in landscape. Verify dismissal and edge motion on hardware.
- Open the [mini drawer](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/4fa1d74bbe38c480b418278180d6957e/svc-drawer.png), dismiss, reopen and choose Running. Inspect [Starting](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/023c6bafbd5ae8bddb6c5ae273a90777/svc-medium.png), refresh and change to Failed. The excluded selection closes. Open [index-worker](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/68affcdc893a4d90a5b154ae58bb6767/svc-filtered.png) and rotate with the drawer open. Returning to portrait retains the worker without reopening the drawer.
- On Pro 13 double-tap Refresh during the removal scenario. There is still no replacement until another explicit read. Its row remains unselected until tapped. In the slow scenario switch cache-relay → cert-renewer → archive-sync. Request a refresh, select cache-relay, press Home and return. Verify its own updated state.
- Model-only coverage includes generation ordering in both directions, a duplicate settled reply, manual versus automatic reads, A → B → A detail delivery, keeping a selected unit across an external change, empty stale data, counts and the query cap. A fixture ID and revision are study devices. Continuity on a real provider needs verification. Scripted failure, removal, loading, unavailable and stale runs suppress subsequent automatic reads for repeatability. Ordinary use polls and refreshes on activation. Reconnect and live timing are untested.


## Measurements and open risks

These are simulator pixel samples, not a conformance claim. Convert embedded colour profiles to sRGB. Within each text rectangle compare the common interior ink with the dominant flat fill using (lighter relative luminance + 0.05) / (darker + 0.05). Exclude antialiased edges. For changing glass use a local estimate. Values below 4.5 for ordinary text need review.

| Area · points from top left | Light ratio | Dark ratio |
|---|---|---|
| Phone Running word (310,308)–(379,337) | 6.63 | 9.54 |
| Phone Unknown reason (76,556)–(292,589) | 6.80 | 10.66 |
| Phone first reason (75,255)–(185,271) | 9.09 | 10.10 |
| Pro 13 selected failure (330,762)–(490,806) | 5.44 | 5.51 |
| Pro 13 selected metadata in that region | 7.57 | 7.47 |

The mini drawer count (276,167)–(300,190) measures 17.49 against #E3EBF7. Review that fill and #2A3442 in dark, with #48484D and #C7C7CC for supporting text. These are prototype colours only. The native Find placeholder over scrolling content (64,798)–(167,817) is weak, about 1.7–1.8 in light and at best 2.46 in dark. Even at the light scroll end it is about 1.72. Test a persistent darker prompt or a separate visible Find label against an opaque surface before approval.

- XCTest reported 44 × 44 for Clear and Refresh, 322 × 44 for the empty search field and 52-point filter rows. Direct taps 21 points above and below centre worked for Clear and Refresh. The window menu reports 48 × 36, mini Filters 36 × 36 and Done 66 × 36. Verify native hit expansion and target the full 44 in the host.
- The reporting-only audit recorded four text-clipping warnings and one contrast warning at the bottom of the visible list. Names appeared whole on the normal phone. The [stress row](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/30cc15cfc1d1df2586d5d0fb7e96c906/svc-edge.png) does truncate. [Increase Contrast](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/b6819445a5baac6218af949fbde0ce47/contrast.png), [largest type](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/419959f94d6c8fed312b9fa8d29a6702/ax5.png) and the [360-point mock frame](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/a5c11411dbf9ae457aa04370d29f0468/installed360.png) are visual checks only. Review AX sizes in the inspector and with the keyboard. Check announcement order, stale updates, selection and focus with VoiceOver, Full Keyboard Access, Reduce Transparency and Reduce Motion on devices. These checks remain open.
- Across the initial UI and model runs, 15 model tests and 12 interaction cases passed. The audit is separate. The initial recovery selector failed, then the full-window button passed by accessible name. XCTest sometimes missed the post-rotation idle notification, even after visible orientation changes. Allow an extra minute or isolate rotation. Read the linked results for the reruns.

## Read-only web reference

[Computed styles and viewport samples](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/e4e775118380d49e8c319e12439f96b7/Services-web.txt) cover both appearances at widths 360, 402, 699, 700, 834, 899, 900, 1032 and 1280 in WebKit 27.2 and Chromium 159.0.8154.6. Used the existing local bundle with the repository's read-only ScopedServices fixture and no capability grants. The reference checkout 0fc2c6d and GitLab main c8964bb have the same git tree. No horizontal document overflow at those sizes. Browser screenshots are comparison evidence, separate from the simulator study.

At 402 the search container is 370 × 44. WebKit reports an opaque white or #1C1C1E container with no backdrop filter. Chromium reports 78% opacity on the background colour with 20px blur and 1.5 saturation. Both report 16px blur and 1.8 saturation on the input, plus 2px on the toolbar pseudo-element. At 1032 the pane clients are 224, 334 and 472 pixels in WebKit. The inline input itself has blur. Multiple computed filters are a layering risk. Inspect the actual surfaces under motion before adopting any treatment. These probes do not certify installed launcher framing.

## Review follow-up

[18 model checks and three phone retests](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/77164396be25ae9bfebbffcb7ecab1b7/Services-regression.txt) cover a retained selection after filtering, two identities sharing the same revision, a previously delivered definition becoming outdated and the main touch scenario. After dragging the keyboard down, return to Filters and choose Running. [The query remains with the keyboard dismissed](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/785297c4f8ebd799a018802fcbaad3ce/svc-dismissed.png). With the field active, [rotate while typing](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/282d47114929b2eac029494e76e8360b/svc-turn.png) and [return to portrait](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/ca9474b44cf1c06bb1faae0fa7089c13/svc-rotated.png). The study allows 600 ms for focus loss during layout changes. Test unusually slow and repeated resizes and immediate dismissal separately.

On mini, type bui in portrait, rotate from two panes to three and finish with ld without another tap. [Landscape with the completed query](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/3d7f43293147020ffc984a27d15390c6/svc-tabletFocus.png) and [18 model checks plus the mini focus test](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/46fda27e61f091f3df64286f9e499733/Services-rotation.txt) cover the second boundary.
