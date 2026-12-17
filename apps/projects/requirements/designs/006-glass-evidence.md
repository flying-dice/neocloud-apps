---
type: design
status: "PROPOSED"
---

# Projects · Replay and evidence

[Review the design](004-glass.md) · [Conduct a session](005-glass-brief.md)

## Run the study

Use Xcode 27.3 (27C47), iOS simulator SDK 27.3, iOS 27.2 runtime and XcodeGen. From the repository root run the following, replacing the destination with an available tablet for the drag check. Run on one device at a time.

```sh
cd requirements/glass
xcodegen generate
xcodebuild -scheme ProjectsStudy -destination 'platform=iOS Simulator,name=iPhone 17,OS=27.2' -parallel-testing-enabled NO test
```

Open the generated project in Xcode to explore. Start without arguments for Site refresh. Set the appearance in Simulator. PNGs below are full simulator frames of [this study](../glass/project.yml) except for the explicitly separate web reference. The samples are disposable, local and reset on relaunch. They cannot observe or modify a live project.

| Orientation and scale | Light | Dark |
|---|---|---|
| iPhone 17 · 402 × 874 | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/74006c8fd50568964a9dc694a693a9e0/phone-light.png) | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/d4b5c776ebddf3df488d1447b52c38f6/phone-dark.png) |
| iPad mini · 744 × 1133 | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/65e4273ae4ee33ee697af458fd792aba/mini-light.png) | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/a62dc3e9a9166d0559288081ae1be7c3/mini-dark.png) |
| iPad Pro 11 · 834 × 1210 | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/73067e201cbebb8a940457c04d71f109/pro-light.png) | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/36003cb9235837c6b5b4555c0842d13c/pro-dark.png) |
| iPad Pro 13 · 1032 × 1376 | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/ab52ce6127aa58cd98ff08d7819251ab/large-light.png) | [Board](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/529ce8e77efa1e1b8c5a41a34c780cd2/large-dark.png) |
| Inset 360 × 420 with long title | [Minimum](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/bf57b65e8f3385d23cb5f15fe32793f3/min-light.png) | [Minimum](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/8fc0abd29dcc54cc541e68be9b525d16/min-dark.png) |

The inset uses `-width 360 -height 420 -long`. [Below minimum](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/7b6ca5493ab326162eebba3b3863a865/below.png) uses 320 × 568. These expose wrapping and reach, not a live resizable scene. Check [long content](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/52f358cdaecf3bc347219d54c722a3e9/long.png), [maximum text](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/0c02d61c13ddbe9865de34b9ff2a9b5a/max.png) and [Increase Contrast](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/87b6086f690f6b7954e8f1e9420bdc19/contrast.png) separately. The [installed menu](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/6b6b1f20b7ecff436c80aac7121c258f/ncp-launcher.png) is a launcher stand-in. Verify live safe areas, keyboard dismissal and window-menu ownership in Apps before a port.

| Launch option | Observation to reproduce |
|---|---|
| [`-loading`](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/c315bbe34245361e4eb20b5fab08b239/loading.png) | Hold the loading presentation to inspect its geometry. |
| [`-empty`](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/1db3ffa5cb57069712677014b382ef29/empty.png) | Start a project without a parent project to return to. |
| [`-failed`](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/f626b601d3cfe7cf936518863e757422/failed.png) | Use Try Again to restore the board. |
| [`-unavailable`](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/90081de8614ba42e2b0e015080727745/unavailable.png) | Recheck remains unavailable. A mock success would imply a provider exists. |

## Technical interaction record

Run [Smoke](../glass/UITests/Smoke.swift) in English. The iPhone tests drive the following sequence across fresh launches. Use project rows in the full phone list, close the 320 pt drawer on mini or work directly in the wide list.

1. Tap Move on WEB-17 and [choose In Progress](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/66198d0c309349f442f3cbde715a10c2/ncp-menu.png). Verify the [result and Undo](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/f02263cc8d376e5fe1ef7e6f940f702b/ncp-moved.png), find the [status in Issues](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/84fbed53fb5892cd0fc230e3c3cb0bd4/ncp-issues.png), undo and page to the [next lane](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/5e9163eef9b00a382de34ff9120f8407/ncp-next.png). Rotate to [landscape](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/da9202c7c995012d4acce185369ce325/ncp-wide.png). In a second launch open the [long card](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/ba96f4325d4ec81c7614f7c7695c2479/ncp-detail.png) and try ⌘⌥2. In `-incoming` the [agent wins](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/a70cbaf8ce81a4861f85509a8b405b47/ncp-incoming.png). Issues must say Done without Undo.
2. In [Pages](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/9d878892dc515ed1de850440fc3e88e4/ncp-pages.png), open [Release notes draft](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/987d2b3b69160b7aceac58cdb179513e/ncp-read.png) under Launch plan → Launch checklist. Launch with `-refuse`. Edit the body, type “pro”, [rotate](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/273eccaaa198f9d8fe128075b123efa7/ncp-land.png) and complete [“jects”](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/55c7f2cc23ac6d9b32a47eb68ebc3fb0/ncp-rotated.png). Try ⌘N inside the sheet. Save once, read the [refusal](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/383fc196e16d659f277bf3660dfbfd08/ncp-refused.png), close and choose [Keep Draft](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/ab4c4bfef2ef9a5d008cbfab8fe4a74f/ncp-choice.png). Go back twice and switch to [Onboarding](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/54e50f3fcdcfef3cb7fe8136637f641d/ncp-other.png). Return to WEB and edit again. Compare the [restored body](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/f2116148f6897f52e9244300983796b1/ncp-restored.png) as a full string before [retrying with ⌘S](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/5aefe8136c91bc9ab8d670934f97679a/ncp-saved.png).
3. Open Launch plan → More → [Delete Page](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/4f5e3691f16484da80eefa1f5d9edd35/ncp-delete.png). Cancel and reopen, then try Escape and Return. Leave via Home. On [return](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/8e38b45118ff6a3fd1c898dda273a10d/ncp-home.png) verify no question and the original child. Reopen and confirm deliberately only in the disposable sample.
4. In `-installed` open the window menu and [project list](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/6e3532927a0b94818fd1fe941fd7417f/ncp-drawer.png). Reselect WEB and open [Add Issue](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/0a96655d02f0ebd65d41ab2fbd07b832/ncp-add.png). Double-tap entry and submit in a fresh fixture. [One new issue](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/413948aa9ae81cf1e69bd30ae748893c/ncp-added.png) should appear. Compare [New Project](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/899bcb19b41d0c903de923056b796131/ncp-create.png) with the empty workspace. Add WEB2, select Pages, verify Save disabled and close the untouched new page.
5. On [mini](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/3e0d373e60412abc1a5ec181cf9db2e6/ncp-panel.png) switch away and back. Press WEB-17 for 0.7 seconds and drag onto WEB-12. Check [In Progress](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/fbdc5e2f964b95b2b22abeaef22d2a6e/mini-drag.png) and undo. [Rotate](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/87fc463ed6b5e52fe8269b55095f50eb/mini-wide.png) into the docked layout. On the 13-inch run `-slow`, request Done and select Onboarding within five seconds. Verify [no Undo there](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/ae1c7405d6004e0bb01905380853915a/ncp-bound.png) and Done in WEB on return.

The [16 model checks](../glass/Tests/ModelTests.swift) independently exercise callback ordering, stale drag revisions, Undo identity, stale save success and refusal, cancellation and reopening on the same target, tree changes and key validation. They use a manual callback queue in insertion order and cannot establish rendered behaviour.

[Results and audit](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/0998b7bfbc94abaa24c5432e50e34995/Projects-study-results.txt) · The first review build at `9d62b74` passed its 14 model cases. Ten iPhone cases completed including one reporting-only accessibility inventory. The mini drag and 13-inch delayed-selection cases passed separately. ⌘⌥2 changed status. ⌘N did not create an issue over the editor. ⌘S saved the restored draft. The focused landscape text view recovered from 1.7 pt to 178 pt including scroll insets. The Title control takes the place of the project breadcrumb in this compact orientation. Immediate Back during sheet dismissal failed in the pilot. The replay waits for the transition to settle.

**Revision.** A new move withdraws the previous Undo. Successful reversal reports the key and previous status through the same visible and spoken result as a move. New keys use the same two-digit minimum as the sample, including UI-04. The [retest](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/2d2d075ff329b18628e975cbecf40a51/ncp4-fixed.txt) adds two model regressions and checks both keyboard commands without a touch fallback. See the [updated result](https://gitlab.beluga-sirius.ts.net/-/project/98/uploads/da7a5e40436d89e4399d81101c93ca5d/ncp-undo.png). Other captures above document the unchanged layouts from the first review build.

**Keyboard gap.** Both synthesized Escape and Return left the deletion prompt open. Neither deleted anything. Touch Cancel and Home cleared it. Safety passed while keyboard dismissal remains unresolved. A pilot Pro 13 run hung waiting for SpringBoard after rotating back. After restarting the simulator, the final drag and rotation check ran on mini and the delayed switch ran separately on Pro 13.

## Layout and contrast

On iPhone 17 the first lane is 338 pt wide with a 36 pt reveal past the 12 pt gap. A usable width from 640 fits all three. At accessibility sizes the lanes stack. Below 700 and on phones in either orientation use a full list root. Tablets 700–899 use a drawer. From 900 use a split with ideal sidebar 220/1032 of width, constrained to 200–340. Approve this clamp separately from the desktop proportional rule. Navigation and collections scroll independently. Do not infer support for every keyboard and text-size combination at the minimum.

XCTest measured the phone segment at 49 pt, Move 80.7 × 44, Undo 58.7 × 44 and Dismiss 44 × 44. Move accepted direct taps 21 pt above and below centre. Undo worked at −21 on phone and +21 on mini. Dismiss worked at +21. Alert buttons measured 140 × 48. Native toolbar items reported 36 pt height and menu rows 42 on phone and 38 on iPad. Their full hit area remains unproven. Require 44 in the port.

I sampled repeated foreground pixels against the local fill in sRGB simulator PNGs and compared relative luminance. These are spot checks, not whole-state certification.

| Sample | Light | Dark |
|---|---:|---:|
| Card title | 21.00 | 13.94 |
| Project counts | 3.44 | 6.36 |
| Move | 3.52 | 4.31 |
| Add Issue | 3.53 | 3.23 |

Increase Contrast lifted both Move and Add Issue to 4.57 and the project summary to 5.97 in light mode. The docked selection measured 14.88 light and 14.01 dark. On the mini drawer the name and count changed from 2.69 and 1.67 to **16.03** with system label ink over #d0e3f8. The floating result text read 20.65 over Board and 20.29 over Issues. Undo fell to about 3.46. The visible card edge on the right signals sideways movement. At 360 × 420 or in landscape the action can obscure part of a card until it scrolls clear. Check reach and clearance with a real narrow keyboard.

The XCTest audit is an inventory. Its passing harness recorded **two contrast failures** (Add Issue and the partly exposed In Progress label), **ten near misses** (metadata, keys and Move) and **one clipping warning** (project counts). At maximum text the project summary truncates. Keep the full spoken label and consider wrapping counts. Ask for darker blue on light, higher-contrast foreground on filled controls and stronger metadata ink before changing approved colours. Test against 4.5 for ordinary text and 3 for large text or meaningful symbols.

## Current browser reference

Read-only local reference of the main tree at `62ad5b1`, using the existing matching build at `ba2c7f8` (identical Git tree) and `Workspace.use_approved_board()`. Playwright 1.65.3 visited the direct fixture URL in Chromium 159.0.8154.6 and WebKit 27.2. At widths 320, 360, 402, 699, 700, 834, 874, 899, 900, 1032 and 1280 the document width equalled the viewport in light and dark. At 402 the first lane measured 314 CSS px. At 1032 it measured 250. Sidebar width scales from 220/1032 to about 273/1280. At 834 the list is a 280 px drawer.

The lower-right `.pj-main .nc-collection-toolbar a` measured 44 × 44. Chromium computed `blur(20px) saturate(1.5)` over a 78% fill. WebKit computed `none` with solid white or rgb(28,28,30). The lane itself had no filter in either. These are element observations, independent of parent effects. Keep the opaque presentation usable. Check reduced settings and compositing again on a real installed build.

## Remaining limits

This tests a slice of the workspace. Issue details support status changes, without full issue editing or issue/project deletion. The sample omits key suggestions, rich page metadata, code blocks, live reconnection, drag preview parity and real agent writes. New pages exist at first successful save. Only existing pages support Keep Draft. A conflicting page revision blocks replacement in this sample. Decision 008 still calls for an explicit overwrite route. Skeleton, validation and failure copy are illustrative. Keep the existing criteria for all omitted behaviour.

Validate VoiceOver speech, focus order and announcements, Reduce Motion, Reduce Transparency, hardware keyboards, all combinations of text size and window height, and the live installed host separately. The drawer observes reduced motion. No simulator automation, model assertion or review substitutes for five representative sessions.

## Related

[Workspace contract](../stories/022-use-the-fleet-workspace.md) · [Writing](../stories/011-write-a-page.md) · [Failure](../stories/015-recover-from-a-failure.md)
