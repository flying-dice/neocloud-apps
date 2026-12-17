---
type: design
status: PROPOSAL
---

# Comparing the Todos windows

[Issue 2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-todos/-/issues/2) asks whether a person can predict where a task will go, capture it quickly and get it back after it disappears from Today. The [proposal](007-liquid-glass.md) and [session plan](008-liquid-glass-brief.md) leave the card, stories and [portfolio rulings](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) in force.

## Whole windows

Open the PNGs at full size. The first column is the [approved pair](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-03-migration-review/01-todos.png). The middle column is a local build of [GitLab main](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-todos/-/tree/7bfd4cd3bbc9f8dbad7f7a61d170d45a154b20ba) with the browser fixture. The right column is SwiftUI on simulators. All images are original project attachments checked against the local files.

| Approved | Current in WebKit | Proposed |
| --- | --- | --- |
| ![Card](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/24ee1ac640e4f4d33b3723f9b7aae0d2/card.png) | ![Phone](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/79f18ad19c38a3a0c2159e6544e302b3/webkit-402-light-standalone.png) | ![Phone](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/62a6ff131e4cb82c805bc90d466be1f5/l-iPhone-17-light-portrait-today.png) |
| [Same card](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/24ee1ac640e4f4d33b3723f9b7aae0d2/card.png) | ![Tablet](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/c131d2c1ec42db45464986091a18c604/webkit-1032-light-standalone.png) | ![Tablet](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/e1a2398d30e2ff55c9b583a0d8abdd85/w-iPad-Pro-13-inch-_M5_-light-portrait-selected-detail.png) |

**Reviewed.** The card uses an edge-to-edge white task list and a rectangular field with a submit arrow. The current phone groups its rows on grey and gives the field and plus separate rounded shapes. Both say “New todo” without naming a destination. Personal is where the next task goes, even with a Work task selected in Today. Decision 006 already asks for that name. The question for research is whether the proposed persistent cue earns its space when the keyboard is up.

**Measured.** The [computed styles and rectangles](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/cccd750e474bebf0fdc0e93f6c5fdc20/web.txt) record engine and viewport, frame, root opt-in, then each element’s class, test ID, x/y/width/height and three sets of content, fill, backdrop and colour for the element, before and after. Reproduce with the locked build, repository board fixture on loopback, 3 December at noon UTC, 2× display, selecting the checklist above 700 px. Inspect the toolbar, field, input and submit link plus both pseudo-elements. At 402 × 874 in light mode, WebKit 27.2 and [Chromium 159](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5567b15766939ce2b793c516c1ea6363/chromium-402-light-standalone.png) place a 310 × 44 field beside a 48 × 48 Add inside a 64 px footer. Only the toolbar’s before layer in that group reports blur(2px). The parent is opaque. A computed filter gives no assurance of visible refraction over scrolling rows. For a later Framework7 Svelte trial, use the existing toolbar surface as the only filter owner. Avoid adding a second filter over the generated one. Inspect real scrolling pixels, the parent fill, both pseudo-elements and clipping. CSS cannot reproduce native Liquid Glass optics. At 1032 the WebKit New List link itself measures 110 × 28. Test the whole hit area in the host.

| WebKit reference | Light | Dark |
| --- | --- | --- |
| Minimum 360 × 420 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/cf1bf45d388401082f5dc1b8665759e4/webkit-360-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/195371f56646cf166e9d9f797ec2cfac/webkit-360-dark-standalone.png) |
| Phone 402 × 874 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/79f18ad19c38a3a0c2159e6544e302b3/webkit-402-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/b8c0fc22cdb03bee69252014455581cc/webkit-402-dark-standalone.png) |
| Landscape 874 × 402 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/99a5c54de1e89fa64e439db323990286/webkit-874-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/8c45336c039c6161c2fa94d2b95e1911/webkit-874-dark-standalone.png) |
| Tablet 834 × 1210 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5856e6bbfbbba0d7ce8feb753ff38ad2/webkit-834-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/75f6012008474e968fdd942721c37c3c/webkit-834-dark-standalone.png) |
| Tablet 1032 × 1376 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/c131d2c1ec42db45464986091a18c604/webkit-1032-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/6451bc21b2ffb17098df7aeb185fded1/webkit-1032-dark-standalone.png) |
| Desktop 1280 × 900 | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/40de22877f7725fbad17b377138ed6ce/webkit-1280-light-standalone.png) | [Open](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/80051379ddf2e3a1886decc37a7764fd/webkit-1280-dark-standalone.png) |

WebKit scales 270 / 390 / 372 at 1032 to 334 / 483 / 461 plus dividers at 1280. Keep those proportions on desktop. The reference advertises frame version 1. Setting the root frame attribute to [phone](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/36a5ef63daf19470b0ba1e74750c117c/webkit-402-light-phone.png) and [window](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5676fa58e5f0e8fca18a9d5143bb697f/webkit-1032-dark-window.png) exercises CSS only. The launcher owns the inset and menu. Still verify the installed button, 8 px gap, safe areas, focus return, clipping and rotation in the real host. No host or production changes form part of this study.

## Native capture sheet

**Measured.** Xcode 27.3 (27C47), XcodeGen 2.46.0, iOS and iPadOS 27.2 (24B8117), English. The proposal uses a local sample board. “Today” uses the simulator day. Run the [prototype](../prototype/Glass/project.yml) in a scratch copy. Use XcodeGen and XCTest here to build the split Swift sources, exercise live controls and retain the keyboard. Older macOS capture flags belong to another prototype.

```sh
cd requirements/prototype/Glass
xcodegen generate
xcrun simctl list devices available
# Choose an iPhone 17 UDID for PHONE and an iPad Pro 13-inch UDID for PAD.
xcrun simctl ui "$PHONE" appearance light
xcodebuild test -scheme TodosGlass -destination "platform=iOS Simulator,id=$PHONE" \
  -parallel-testing-enabled NO -resultBundlePath /tmp/Phone.xcresult
xcrun xcresulttool export attachments --path /tmp/Phone.xcresult --output-path /tmp/PhoneCaptures
xcrun simctl ui "$PAD" appearance dark
xcodebuild test -scheme TodosGlass -destination "platform=iOS Simulator,id=$PAD" \
  -only-testing:TodosGlassUITests/CaptureUITests/testCaptureSelectedDetail \
  -resultBundlePath /tmp/Tablet.xcresult
```

Use fresh output paths and booted simulators with the onscreen keyboard. Use the same method on mini. In the gallery, full-display landscape attachments retain the simulator's pixel orientation. The 360 × 420 fixture constrains content inside the phone. This is a width and height probe, not a real resized iPad window.

| Device and state | Evidence |
| --- | --- |
| iPhone 17, 402 × 874, light | [Lists](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/29cffc9e5a1b7d1558efe2146e3176f9/l-iPhone-17-light-portrait-root.png) · [Today](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/62a6ff131e4cb82c805bc90d466be1f5/l-iPhone-17-light-portrait-today.png) · [Typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/a8ed870ac554161c21152bcaf3e961f4/l-iPhone-17-light-portrait-today-typing.png) · [Selected task](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/f46e06da51c3fb2c9701484d7a8e45c6/l-iPhone-17-light-portrait-selected-detail.png) |
| Same device, dark | [Today](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/fd23143415278a526476dc6c26f4b709/d-iPhone-17-dark-portrait-today.png) · [Typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/4c7e4a2c0a88d444856de38e19fd8b42/d-iPhone-17-dark-portrait-today-typing.png) · [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/a5a160316b11d04e4bd888adea9d204b/dr-iPhone-17-dark-landscape-rotated-detail.png) |
| Arrangement comparison | [Inline](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/7882a6f6bdf143b82eb7d6d253daf4c7/l-iPhone-17-light-portrait-inline-entry.png) · [Inline typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/68b2438ff4aea6b3245d9976f75d0185/l-iPhone-17-light-portrait-inline-entry-typing.png) · [Over rows, inline](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/9f61eee4a124794cb255a3da08c8def9/l-iPhone-17-light-portrait-inline-over-rows.png) · [Floating](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/ee539cf58722b8d919e9ba8a4d88fb70/l-iPhone-17-light-portrait-floating-over-rows.png) · [Floating, dark](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/d448e3d1f4d70d14976d08a7704eea5a/d-iPhone-17-dark-portrait-floating-over-rows.png) |
| Minimum window | [Resting](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/f4874732c13101e1238e97b676f8d32f/l-iPhone-17-light-portrait-frame-360x420.png) · [With keyboard](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/227b8ff1c81c01f4722ba8b8c685b48d/l-iPhone-17-light-portrait-frame-360x420-keyboard.png) |
| Launch fixtures | [Loading](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/df1e74580a600fadf1e5379d2ce7955f/states-iPhone-17-light-portrait-loading.png) · [Empty](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/807ac83f28ad14b34934f981aa4305dc/states-iPhone-17-light-portrait-empty.png) · [Completed empty](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/61082a02756e69a0fe3fdb6268e364b5/states-iPhone-17-light-portrait-empty-completed.png) · [No lists](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/d996481eaf7ca41db66f4dbc47a4c825/states-iPhone-17-light-portrait-no-lists.png) · [Failed](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/84cc9a8e95a1d5f8fb86f6b2ec45bc4b/states-iPhone-17-light-portrait-load-failed.png) · [Try Again](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/3bb5f16d97bf6b0c61adfcef7700671a/states-iPhone-17-light-portrait-load-recovered.png) · [Tests](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5f4c75ac5e76f3f6c99d3644e5f7295a/Todos-states.txt) |
| iPad Pro 13-inch, 1032 × 1376 | [Launch](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/bc1ab477d6452e1f07e919c686c4472b/w-iPad-Pro-13-inch-_M5_-light-portrait-root.png) · [Light](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/e1a2398d30e2ff55c9b583a0d8abdd85/w-iPad-Pro-13-inch-_M5_-light-portrait-selected-detail.png) · [Typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/f74b8470ba8c2e1d53be617d33de8f60/w-iPad-Pro-13-inch-_M5_-light-portrait-today-typing.png) · [Dark](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5ee456e652d28679e6cd416bff2bba6e/wd-iPad-Pro-13-inch-_M5_-dark-portrait-selected-detail.png) |
| iPad mini, 744 × 1133 | [Two columns](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/979446eb225ec5980a9538a991b97c64/m-iPad-mini-_A20-Pro_-dark-portrait-selected-detail.png) · [Three columns](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/501fe74409394a7ca6b72707e7d018f6/m-iPad-mini-_A20-Pro_-dark-landscape-rotated-detail.png) |
| Maximum Dynamic Type with Increase Contrast, before symbol fix | [At rest](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/400387c60c1831f379267846de069809/ax-iPhone-17-light-portrait-max-type.png) · [Typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/0389d243703540681ebcbac75126e61d/ax-iPhone-17-light-portrait-max-type-typing.png) |

## Interaction evidence

The unit tests run against an in-memory board. [Independent model replay](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/39d136812024aa8196a1b0caaca5d5cb/third.txt) exercised two cases after the second design review. Undo now creates a new instance token so a replay of Delete cannot remove the restored item. A successful resubmission now clears its warning. The [probe source](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/55e82e5c0a269fb360b44a2e850b9c99/manager.swift) also covers the actual resolved target after deleting the first list, the unrelated text retained by Retry, same-ID list hazards and insertion order.

The [light phone run](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/9d5f59db5e17a5b9a139903e09fb7d65/Todos-l.txt) passed 25 model checks and 13 interactions or captures. The [dark phone run](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/8d0a4af2c8e08c452d45c0dad7345a8f/Todos-d.txt) passed three checks. Its landscape test looked for a control below the fold, so the [isolated retest](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/78ea04d440150aa95ad2953df0fb43d3/Todos-dr.txt) checked the selected title before and after rotating. The [wide light](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/c4fdb3ad605c18d1c6c5ef885586f85e/Todos-w.txt), [wide dark](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/1ddc5238c62549cc157e5ae9afa42424/Todos-wd.txt) and [mini](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/72e60e70509d2eeeb1719305af59b00e/Todos-m.txt) runs cover the tablet gallery. The tests evolved during review. See MR comments for final results by commit.

Use [ScenarioUITests](../prototype/Glass/UITests/ScenarioUITests.swift) to replay the following. These are simulated interactions, not participant results. See the Draft MR discussions for the initial findings and subsequent runs.

| Task | What to inspect |
| --- | --- |
| Add while typing | Press Return in Today. [The task and keyboard](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/6bf7e435e42c4305ab461a22b1398052/l-iPhone-17-light-portrait-entry-after-return.png) stay visible. From All, tap Add three times during a two-second save. Tests check three attempts before suppression and one resulting row. |
| Edit | [Check the flag and due day](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5bc7d79d9c596ab5e8100dd3235cad43/l-iPhone-17-light-portrait-detail-due-flag.png). In All open Sort the toolbox. [Choose Tomorrow](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/27017e643d1454327fb7d3d43400360c/l-iPhone-17-light-portrait-due-sheet.png) and save. Cancel Next Week and then cancel a staged clear. Check Tomorrow on the row. |
| Finish and restore | Complete the venue deposit in Today. Back to Lists, open [Completed](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/5c055d7415377e5b08e37cd617448b1b/l-iPhone-17-light-portrait-completed-route.png), restore via its checkmark and verify it reappears in Today. |
| Interrupted edit | An agent completes the other Today row and adds a new task in All. Verify [the title being edited](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/3f393784b4a5343d7a6c9fe63845f410/secondPhone-iPhone-17-light-portrait-agent-during-edit.png), keyboard, corresponding row and count. The two events run on a timer. |
| Back and rotate | Start a draft, go Back and switch smart lists. Verify text stays with its list and the keyboard stays down on return. Turn [midword](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/829a4d54b66e4eb8336f943d87c290c8/l-iPhone-17-light-landscape-rotated-typing.png), turn back and finish without another focus tap. On mini, [create Travel](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/50bd83246d6091fc62aa236af2f8d340/r5-travel.png), [rotate while typing](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/53016dba30b0e519022df597f9e939ea/r5-rotate.png) and [continue](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/e7c76393799e2533a3fafffab6316ec8/r5-back.png). |
| Cancel list deletion | Start “Keep me” in Work. Use More, then Delete List. Compare [light](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/4c661b7eb2b75ff0dce912cc81805c03/l-iPhone-17-light-portrait-list-delete-alert.png) and [dark](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/df6edc3f380a87f88075598287064876/d-iPhone-17-dark-portrait-list-delete-alert.png). Cancel. Confirm the row, draft and counts remain. |
| Recovery | Cause a save failure and verify [Retry](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/719940f52955b25e2453e4ca8e7a556d/secondPhone-iPhone-17-light-portrait-save-failure.png) keeps “Pay rent” for a separate Add. Delete one task, keep [Undo Delete](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/fb6c5ca39b637487168712b22e84b16e/secondPhone-iPhone-17-light-portrait-undo-offer.png) for eleven seconds and restore, then dismiss another offer. |
| Scroll | Scroll All to Item 12. Record its top in points after the gesture and after each timed arrival. [After both arrivals](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/220d74a5aec00d6fba367fab35566c46/secondPhone-iPhone-17-light-portrait-scroll-after-arrivals.png) compare the same identifier. |

**Reviewed.** The card’s proportions leave a 390 pt middle pane at 1032. The proposal fits the same quick entry treatment there as on the phone. Compared with inline, floating reserves roughly another 12 pt above the keyboard and allows parts of later rows to peek below on a long list. An overlaid control may distract from a partially visible row. Both arrangements keep the list name in view. Measure which one people use more accurately before choosing. The two variations isolate placement and surface. They do not isolate the effect of showing a destination because both show it.

## Reading controls over rows

**Measured.** Sample the original simulator PNG at 3 pixels per point. In each [sample rectangle](https://gitlab.beluga-sirius.ts.net/-/project/103/uploads/6c1cc3500198cd8b7a390963b7b55668/contrast.txt) the script reports the most contrasted repeated foreground (at least eight pixels), its count, the most frequent fill and its count, then the sRGB relative luminance ratio. The rectangle is in points, left, top, right, bottom. This is a spot check on those frames. It omits colour management, motion and the rest of each glyph’s edge.

| Foreground over its sampled fill | Light | Dark |
| --- | ---: | ---: |
| Destination at rest and with keyboard | 19.95 | 16.29 |
| Destination over rows | 20.65 | 16.29 |
| Typed text | 20.70 | 16.29 |
| Prompt | 1.30 | 1.53 |
| List name on first row | 4.00 | 5.32 |
| Overdue Yesterday | 3.57 | 6.12 |
| Full consequence in alert title | 17.62 | 16.29 |
| Cancel | 13.08 | 11.03 |
| Delete | 2.69 | 3.91 |

**Judgement.** Keep the primary destination label and the full consequence in the alert title. They outperform the secondary styles in the first render. The prompt, destructive label and some metadata fall below the vault’s 4.5 text target. For owner review, remove the redundant prompt or use an opaque higher-contrast grey. Try #54545A for light metadata, #B8B8BE in dark and #9D1422 and #FF969B for destructive text on the respective sampled fills. These are candidates for measurement. The system alert controls its own destructive foreground. Check Increase Contrast and fallbacks with an accessibility specialist before changing any token. Retain the clock and semibold weight even if red changes.

**Reviewed at maximum type.** With Increase Contrast enabled, the destination wraps onto two lines. The single-line field scrolls to the insertion point. The leading characters move out of view, the arrow crowds the trailing edge and part of the row behind the panel is obscured. The oversized completion glyph reached the screen edge in this review frame. The revision caps only the completion and send symbols at XXXL, keeping the full text size and 44 pt actions. See the Draft MR retest for the revised render. Compare a stacked action row and verify that every row can scroll fully clear of the keyboard. Reproduce with the simulator’s accessibility-extra-extra-extra-large category and Increase Contrast enabled.

## Remaining decisions

- The card and the portfolio’s colour ruling still govern. Seek a decision on the panel, entry cue, revised alert, colour exceptions and duration of Undo. Keep 700 and 900 and desktop scaling. Check bounds just either side with all sheets open.
- Check hardware keyboard focus and shortcuts, VoiceOver order and announcements, device Reduce Motion and Reduce Transparency. Keep a solid inline fallback. Recheck the full 44 pt target inventory, large labels, non-English list names, maximum-length drafts, real tablet split windows and their keyboards. The study uses native system effects and has no simulated backdrop.
- No backend, saved state across launches, reconnection, overnight rollover, real agent or installed launcher was tested. Verify those independently of fixture actions. The host must show the actual service failure. Run at least five representative sessions per the [brief](008-liquid-glass-brief.md) and keep human results separate. Record the packet and the owner's explicit decisions in NEOC-580 before any port.
