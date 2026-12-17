---
type: design
status: "PROPOSAL"
---

# Processes · reading a moving list

[Design and proposed criteria](005-glass.md) · [Session brief](006-glass-brief.md) · [Swift study](../prototype/Glass/project.yml) · [Interaction tests](../prototype/Glass/StudyUITests/Study.swift)

## What am I looking at?

The [approved migration packet](003-neocloud-migration.md) imagines a richer provider. In the reference browser and native study the scope is narrower, so Indexer at 68.2% on the card cannot be compared with a counter of 113 ticks. Look at how quickly you can identify the scope, locate the right instance, compare its readings and get back to the same row. The browser fixture contains two processes. The study uses a longer list to test reordering and scroll clearance.

| Approved phone and tablet | Current phone | Proposed phone |
| --- | --- | --- |
| ![Migration](images/approved-os27.png) | ![WebKit 402](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/8f1922f65049d4b2003613c7d7877785/webkit-402.png) | ![iPhone 17](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e6fc98b70cf0a6458767fb6912ce9bde/phone-light-sample.png) |

| Current tablet | Proposed tablet | Current desktop |
| --- | --- | --- |
| ![WebKit 1032](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/1b11870b9e6fe2ed9dfe0038c357e4e0/webkit-1032.png) | ![Pro 13](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b665724ad49f12bf15f19e529ea2c073/pro-light-sample-detail.png) | ![WebKit 1280](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/af92281b635f0b6b14d2bd2b91a95935/webkit-1280.png) |

The current browser already moves the search field to the foot of the phone and puts resident memory under each name. The [Phase 2](phase-2.md) and shared-frame rules take precedence over older visuals. Notice the CPU ticks label at the left on the phone while counts appear at the right. On the [834 pt tablet](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/52e65f73044d3523cc14248a166cd254/webkit-834.png) the list and inspector share space. Desktop at 1280 × 900 keeps the three panes but has less vertical room than Pro 13. Check the last identity line and related rows in both. Keep the browser fallback operable down to [360 × 420](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0378b1078209102ee36e9adc3493b674/webkit-360.png).

## Browser reference only

I built [Processes a68c59b](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-processes/-/tree/a68c59b1c25271a8d8245b84b66949435129b8ce) and used the [Apps launcher fixture at 69d3fb8](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/tree/69d3fb8563ff582423f854c3f8adcbeb7d374427). Replay the [driver](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/2fea4f1de2bd190312ea7eb1155b194e/host.py) with Playwright 1.65.3, both builds, repo set to the Processes checkout, both tests/browser directories on PYTHONPATH and an empty evidence directory. All provider calls stay inside ScopedHost. The [computed styles and loads](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/6c333eeb6d78ad3de0cd21a081caaae8/host.log) cover six standalone and two framed sizes each in WebKit and Chromium.

At 402 pt in light appearance both computed a 44 pt search field, blur(16px) on the input and a 41 × 38 refresh button with blur(12px). WebKit's searchbar wrapper was opaque white with no filter. Chromium painted translucent white with blur(20px) above the input's own effect. Do not infer equivalent appearance from the CSS class. For a later port verify one filtered surface, flat inner elements, a solid fallback, a 44 pt minimum target and readable content as rows pass beneath.

The phone launcher reserved the 59 pt test inset and centred a 56 × 44 menu. I opened [Home Screen](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/ad729997fcdc37b8b09f786580e4cb23/webkit-402-frame-menu.png), re-entered the app without an extra load, applied landscape insets and checked [the result](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/9ff5a1c3c431bf2134822afe81bad6fb/webkit-402-frame-landscape.png). At tablet width I dismissed [the window menu](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/466fa237458ef741c893948acd109aa3/webkit-1032-frame-menu.png) with Escape. [Chromium phone](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/c43b1be0ac9d8befb5e9ec8f24941ad4/chromium-402-frame-menu.png) · [Chromium tablet](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/bded4ca54fa7e7a3d5476729f639a539/chromium-1032-frame-menu.png). These are fixture windows. Verify resizing, insets and lifecycle in the real launcher before a port.

## Simulator windows

Xcode 27.3 (27C47), iOS and iPadOS 27.2, portrait unless marked. All readings are invented. Launch without arguments to see the unavailable provider. Try Again keeps it unavailable. For a recoverable first failure use `-failed`. The flask opens fixture controls. The [mock window menu](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/2c7f370f5817b786af959a345d0a59fd/phone-light-sample-installed.png) checks spacing only. Use the launcher reference above for actual controls.

| Scene | Light | Dark |
| --- | --- | --- |
| iPhone 17 · unavailable | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/3723b5cce31f268dfcd4c242e1127359/phone-light-default.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b0a5f9af1459db117155522bb40ca860/phone-dark-default.png) |
| Phone · reading | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/63f73cfc5aef23863d6917741456fa3c/phone-light-loading.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/f1874ff69cc9454383a62ee7e595d9a2/phone-dark-loading.png) |
| Phone · table | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e6fc98b70cf0a6458767fb6912ce9bde/phone-light-sample.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/79ccf0fcaede06bc5f0ce8d66f14cf1c/phone-dark-sample.png) |
| Phone · inspector | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/27ccfb285426c2441f76b608af7fbe79/phone-light-sample-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/66966d34a84168c6b63001c7569bbc84/phone-dark-sample-detail.png) |
| Phone · This Machine | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/895c33624c70cb5d4558e5fadbfd9054/phone-light-sample-machine.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/7b5d3a14c8d05d3c57c95db5f4cef708/phone-dark-sample-machine.png) |
| Phone · empty | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/3b1843163686c18d7b5a49ae408ffdce/phone-light-empty.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e69397e3fd4a06f82cdd6242faf6e980/phone-dark-empty.png) |
| Phone · first failure | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b581720291e142da58cab862eedbd1ff/phone-light-failed.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/df1b9d36cde83d76c256da3a827d1679/phone-dark-failed.png) |
| Phone · stale | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/ae0a6e693c840dde9b363b4e546dc1ae/phone-light-stale.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/6faf7a6a4b2798dcd1632edf0dd90742/phone-dark-stale.png) |
| Phone · installed mock | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/2c7f370f5817b786af959a345d0a59fd/phone-light-sample-installed.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/60e1d8e229628ab47ffe92d477d122de/phone-dark-sample-installed.png) |
| Phone · maximum text and Increase Contrast | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/bd01f65670ff9a9f559ddc02442ca716/phone-light-sample-ax.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b2210b45d1d83d462fef0e7610dcf244/phone-dark-sample-ax.png) |
| Phone · unavailable at maximum text and Increase Contrast | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/404879af88e119b48d816cc193c14271/phone-light-default-ax.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/2f305b412ad88e06220563cac01b7cec/phone-dark-default-ax.png) |
| iPad mini · inspector | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0ba0933c902175bb9ec051aff5026c65/mini-light-sample-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/158d4de3eb2f718e895e50b9c6ca7e16/mini-dark-sample-detail.png) |
| mini · list in 360 × 420 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/3d053898fcf105941acede14fca0fbcd/mini-light-sample-narrow.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/23e7e388f60e2caff5a6b236c7278369/mini-dark-sample-narrow.png) |
| mini · inspector in 360 × 420 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/45621094e9fb3f513aeec68be28ee36c/mini-light-sample-narrow-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/c3378a4d37b7ac349a39e3bc70c70ab9/mini-dark-sample-narrow-detail.png) |
| mini · list in 320 × 568 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/a2aa0c1bbade5089c43b1fd64b377d08/mini-light-sample-small.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/cb6cd0baff1375b0177e7dd52eb5b9f2/mini-dark-sample-small.png) |
| iPad Pro 11 · inspector | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/3c07ac9b3c52cf78856550c5cc5f127b/eleven-light-sample-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/438b92b51dff753a3dae07ca94e71f35/eleven-dark-sample-detail.png) |
| iPad Pro 13 · inspector | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b665724ad49f12bf15f19e529ea2c073/pro-light-sample-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/c9772d945344069ee1006ea107a49da1/pro-dark-sample-detail.png) |
| Pro 13 · unavailable | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/ab17db0c10ba244e9520495f5f6ee71c/pro-light-default.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/85ef08b77eafbd727150974b293e2b82/pro-dark-default.png) |
| Pro 13 · installed mock | [Light](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/47257bff191d7dec8e459e9f507fe713/pro-light-sample-detail-installed.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/db57bc789a54a26fe79f4967ab20e5b7/pro-dark-sample-detail-installed.png) |

## Tasks and risks

| Exercise | What to inspect |
| --- | --- |
| Scroll and sort | [Start](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e10ce83731aa5dd8e2cae5cac383899f/shot-start.png), [last row](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/fcef4bca160c1f2f364019cc872c02a5/shot-end.png), [sort](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b6f5aa50f7a84774946cd6a7bba658a8/shot-sort.png), [scroll motion](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e584558b501ad5a036aad99b8f592023/scroll.mp4). Tap 21 pt either side of Sort’s vertical centre to change to Memory and back to CPU ticks. |
| Find and return | [PID prefix](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/d46e7c49944e6be2057c50428ed0efae/shot-filtered.png), [detail](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/1be464833cc913bba8f47f4eda277cfa/shot-detail.png), [Back](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/6e3b2b7d99aa48bf52700d098cfbae1e/shot-back.png), [pinned outside matches](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/5cb25d2b95d4266416e02004c0f4af99/shot-pinned.png). Tap Clear at +21 pt. |
| Change orientation | [Typing](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/4ba0c7706c0d70eab6295bae05a7b387/shot-typing.png), [turned](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0c11ce64b6d85ff4c336c47f3f948585/shot-turned.png), [after Search](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/6f921abd9dc5459ecd74434b344f9117/shot-complete.png), [keyboard motion](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/f946862614c06d653b765b69e1132150/keys.mp4). Check PID 20416 and dismissal. |
| Replace during Force | [Open](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/05910f69c57759cf9db31972c32a839f/shot-force.png), [withdrawn](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/34809572c3a779a095f8f3b1226ed421/shot-reused.png), [chosen anew](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/10d567806d378cc525a2d31b78a9f006/shot-new.png). The same PID and name now have a different start tick. |
| Interrupt Force | [Confirmation](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/05910f69c57759cf9db31972c32a839f/shot-force.png), [return from Home](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/77b701b19f3f04242640cb8e2bc78c04/shot-resumed.png). Check that no result is reported and a new decision is required. |
| Ask to quit | Compare [refusal](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/3109448e414a56f3581c1b29cc4a308d/shot-refused.png) with [confirmation after a double tap](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/48a43048c1396d2c4da2c96cec14233e/shot-ask.png) and [simulated success](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/375217cedd2d387c6ace2e3e2f6cd7fc/shot-sent.png). |
| Recover | [Stock](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/a7b71030c1c61218c066d025578806ee/shot-stock.png), [after retrying a recoverable failure](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0c664da219b645fea0ed44a6246fc70b/shot-retry.png), [unmanaged](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/d63ed736a65ac04138a39a7d71026366/shot-unmanaged.png), [stale](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/e2549a937a957301afe5c4ee257a29a1/shot-stale.png). No endings should be available on a stale reading. |
| Sections | [Full-screen root](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/5e0056b83712e653ae427610f0576494/shot-menu.png), [This Machine after ⌘R and ⌘F](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/aaf71495a68c715cf60d29dabcdd2473/shot-shortcuts.png), [landscape inspector](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/327e91c44127bf2a1b816b7a3f0d093f/shot-landscape.png). Watch for focus escaping into search or the list appearing behind the wrong section. |
| Tablet | [No selection](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/342eaa099e883125ee8da39830f8fdc4/shot-pad.png), [indexer](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/ad24e3fee2e7013ceb7117df7ab90a9c/shot-indexer.png), [worker](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/f47eb6640a4ff0bcba495e186de6f004/shot-long.png), [landscape](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/74d6451fbce70365aff40cde81aa0a56/shot-wide.png), [after Home](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0d1e7441ce5d4defdcdc10b115cd74e4/shot-resumed.png). |
| CPU reorder | [Before](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/f06751067829e3057076dae09b25e212/shot-before.png) and [after](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/257834443ce2bdf480305187cff5c8ee/shot-after.png). PID 20416 moved past 18442 while staying selected. |
| Pro 11 | [Before focus](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b5bd8e07bdf2385b1c0f446e1c872af9/shot-long.png), [with focus](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/0be3c84d68b8e10f21554c4bc7e526bc/shot-focused.png) and [after rotation](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/27f27f23b9350757c0faa81080be589c/shot-wide.png). The selected worker remains marked when the field takes focus. |
| Revoke management | [Withdrawal](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/730a16b860795335acfbfe5750b5ee94/shot-revoked.png). With `-detail -revoked` leave the alert open for 1.5 s and verify both endings become unavailable. |
| Change selection during an ending | [Indexer while waiting](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/57ba0860160b1ee4dc1264b85d1dbfb1/shot-other.png) and [return to the worker](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/df178427811ac80e3d942ab058ced645/shot-returned.png). Use `-detail -slow -refused` and change selection within five seconds. |

## Replay

From `requirements/prototype/Glass`, run `xcodegen generate` and open `ProcessesStudy.xcodeproj`. Run ProcessesStudy on a 27.2 simulator. Add arguments from the [brief](006-glass-brief.md) to Run. The generated project and app plist are disposable. Use the StudyUITests cases individually. On iPhone 17 run all phone cases, excluding testPad and testTabletLateResult. Run those two tests separately on an iPad. Disable parallel testing for the rotation and Home cases. Restore portrait between runs.

Model checks run separately from touch automation. Download [Checks.swift](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/b3a42f84f73082c583a55070f1646deb/Checks.swift) alongside the project file. On the review Mac run the following.

```sh
swiftc -parse-as-library -swift-version 5 ProcessesStudy/Model.swift ProcessesStudy/Store.swift Checks.swift -o /tmp/check-process-fixtures
/tmp/check-process-fixtures
```


## Accessibility and interaction evidence

Accessibility sizes switch to a stack. The text and icon growth inside the floating bar stops at accessibility size 1. In the largest type and Increase Contrast captures, the count and scope push most rows below the fold. The unavailable state needs scrolling to reach recovery. Review that cap and the amount of status text with low-vision participants.

I converted simulator PNGs to sRGB and compared the most frequent fill in a crop with the darkest ink present in at least ten pixels, or the lightest in dark appearance. These estimates depend on antialiasing and the moving backdrop. [Measurement script](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/7e3996b7690ee06b4d812a50a75538d1/contrast.py) · [coordinates, RGB samples and ratios](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/91b71cf755225c5cacc463d1b9f2228d/contrast.txt)

| Sample | Light | Dark |
| --- | --- | --- |
| Phone Sort over rows, then at bottom | 3.46 and 3.30 | 3.45 over rows |
| Search placeholder over rows | 1.73 | 2.25 |
| Terminate | 2.57 | 4.90 |
| Force Terminate | 2.54 | 5.08 |
| Selected identity on mini | 9.14 | 8.88 |

**Open contrast failures.** Several text samples fall below the vault’s 4.5 target. Test a stronger semantic placeholder and darker action ink on light surfaces. Try primary label ink with a coloured symbol on the actions. Preserve the explicit warning, distinct glyphs and disabled reason. Seek owner review before any shared colour change. A few crops cannot establish conformity across all states.

The [28 model checks](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/c4c38d0c4a77e76b68bb3781889c1617/model.txt) include identity, sort order, selection before and after a read, stale and revoked permission, exit, a cancelled decision followed immediately by another, a reset with work pending, interruption and a single refresh on return at Never. These are in-memory checks with no operating system processes or provider calls.

The [XCTest outcomes and control frames](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/2a3c34101b253e296bbb46171b1c3901/controls.txt) separate the initial key probes from later safety tests. In portrait, Sort changed at −21 and +21 pt, the search field followed the software keyboard through rotation and Search dismissed it. The worker retained its selected trait after Back. In the current build Try Again was 54 pt high and worked at both offsets. The stale inspector prevented ending until recovery. Failed first reads and the unavailable fixture have different outcomes after a retry. The test data cannot prove what a real provider would return.

The built plist sets the minimum OS to 27.0 and disables multiple scenes. The iPhone 17 captures are 402 × 874 pt, mini 756 × 1158 pt, Pro 11 834 × 1210 pt and Pro 13 1032 × 1376 pt. The 360 and 320 pt windows use the mini display. Screenshots taken during UI tests can include system chrome from the previous app. The study uses no external Swift packages.

## What remains open

- The safety test and keyboard acceptance test have different outcomes. A synthesized [Return](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/74014419a35e38d96925f81e2c24a80e/shot-return.png) or [Escape after ⌘R](https://gitlab.beluga-sirius.ts.net/-/project/97/uploads/1c6a73654120c284492cc88144b9a073/shot-escape.png) left Force open on this simulator. Neither sent the request. Explicit Cancel worked. The replay logs a touch fallback when necessary. Do not count this as keyboard dismissal. Keep the Cancel default and verify hardware keys, focus return and Escape separately on device.
- Verify VoiceOver focus and announcements, Reduce Transparency, Reduce Motion, all Dynamic Type combinations, switch input, every edge of every control, free resizing and keyboard occlusion in a real narrow window. The mini frames are fixed rectangles inside a native simulator. Landscape XCTest PNGs retain simulator orientation metadata. The motion excerpts are scaled and trimmed.
- No node, production action, live launcher or participant was used. No provider success or product approval is implied. Run the [session brief](006-glass-brief.md) before deciding. Independent findings and retests belong in the Draft MR.
