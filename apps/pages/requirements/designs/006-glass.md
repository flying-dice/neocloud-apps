---
type: design
status: "PROPOSAL"
---

# Pages · whole windows and replay

[Judgement and proposed wording](004-glass.md) · [Unrun session brief](005-glass-brief.md) · [Native source](../prototype/Glass/project.yml) · [UI scenarios](../prototype/Glass/StudyUITests/Study.swift)

## The first decision

Which folder can I visit from here? Compare the reported state with the address. The example card shows a richer provider. The current browser build uses a remote Alpha fixture. The native Alpha fixture simulates viewing the node locally. Neither fixture proves that a real folder can be reached.

| [Approved](../approval/index.md) | Current WebKit fixture | Proposed iOS 27 |
| --- | --- | --- |
| ![Phone card](../approval/iphone.png) | ![Phone list](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/4e013f7db54258eeb3e6a4a0b834b6da/webkit-402.png) | ![Study list](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/55c71e868666a53f705a11511030c824/phone-light-alpha-sites.png) |
| ![Tablet card](../approval/ipad.png) | ![Tablet list and inspector](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/6b29e88a1293433c7aaa4501573474a0/webkit-1032.png) | ![Study inspector](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e374493cf55d51d18697da34cd565afc/pro-light-alpha.png) |

The phone card opens inside Sites. Story 019 and [Phase 2](phase-2.md) require [the phone root](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/0e913bbb153608d02c5d1c459bdb0837/webkit-402-root.png) first. Compare [proposed launch on stock](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/4d203da5cf842293167b36394e83b1f6/phone-light-stock.png) with [proposed launch on Alpha](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b015850e995706a1c328609da4957e3f/phone-light-alpha.png). The December [stack note](003-framework7-svelte.md) describes header Add on phone. The current phone already floats Search and Add at the bottom. The current 1032 pt toolbar pairs Search and Add at the top and a tap reveals the [search field](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/9c9acf3b9c87cf8a4f7f63ae7338cd77/webkit-1032-search.png). Evaluate placement, reach and state clarity separately.

## Measured · shared frame reference

A local Playwright 1.65.3 run paired [Pages at 902c3d0](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-pages/-/tree/902c3d0eaca9e0bca9b4c4878fe2b38605304833) with the [Apps fixture](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/tree/69d3fb8563ff582423f854c3f8adcbeb7d374427). The [trace](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/71619d7d57395653e49b22a481838722/host.log) and [driver](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/937f000b5dcd94387ba1a68be73655c0/host.py) cover six standalone sizes and two launcher sizes per engine. Build each checkout locally. From a scratch directory containing evidence/, set the repo environment variable to the Pages checkout, put both tests/browser directories on PYTHONPATH and run the driver. The host was local with synthetic data, safe insets and an iframe. No live install was changed.

| Reference | WebKit | Chromium |
| --- | --- | --- |
| 360 × 420 | [Sites](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e0c7b89d166afbd07da0e08e8c84244a/webkit-360.png) | [Sites](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/3cf97f490734990e25ffc3ea6eb36bec/chromium-360.png) |
| 834 × 1210 | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/d92a423efe1cadb62ca75e75bf4817ee/webkit-834.png) | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/669e0090413ebe0eda987ce590e2eae4/chromium-834.png) |
| 1280 × 900 | [Desktop](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/831c35c53143f4521380339c29d6462c/webkit-1280.png) | [Desktop](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/957254380fb6c01c6cb272fca7f2a735/chromium-1280.png) |
| 402 × 874 installed fixture | [Menu](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/fcaca0859317f590808416646b9bab24/webkit-402-frame-menu.png) | [Menu](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/31faf5a82122ef1e2c43fcab8758f8c2/chromium-402-frame-menu.png) |
| Home, return, rotate | [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/5138971d27d0e979b35afd54c78efd51/webkit-402-frame-landscape.png) | [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/fe40aa781f0937e21f41f42a2f8432f0/chromium-402-frame-landscape.png) |
| 1032 × 1376 installed fixture | [Window](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/391fb9a19f8c1d5f5183d90947b7f947/webkit-1032-frame-menu.png) | [Window](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/0d049ccfaef7449c9e1500a516043518/chromium-1032-frame-menu.png) |

Desktop's list starts at 260.45 and spans 396.89 CSS px, matching 210 and 320 scaled from 1032. The phone host reserves 56 × 44 at the simulated 59 px inset. Its window counterpart measured 36 × 24, below the target. Verify the effective hit region with the frame owner. Home and return kept one load in both engines. Installed landscape at 874 uses two panes. Both engines computed saturate(1.8) blur(16px) on the menu inner surface and search input. The phone search wrapper was opaque white in light appearance, and its own filter was none. Check the composited result over scrolling rows and with transparency reduced before proposing an equivalent. No shared change here.

## Measured · native windows

Xcode 27.3 (27C47) with iOS and iPadOS 27.2 simulators. These are whole simctl PNGs. The narrow example constrains the study inside mini. Installed shows a mock launcher menu with disabled commands. The actual host owns the first toolbar slot and the status inset. The single-scene study uses a separate top inset for that mock.

| Device and launch switches | Light | Dark |
| --- | --- | --- |
| iPhone 17 · 402 × 874 -stock | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/4d203da5cf842293167b36394e83b1f6/phone-light-stock.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/01e8833f32e0ae01bd45601cbbb16931/phone-dark-stock.png) |
| iPhone 17 · 402 × 874 -alpha | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b015850e995706a1c328609da4957e3f/phone-light-alpha.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/fa5dbb3f8e4843996691e48a6ef3d133/phone-dark-alpha.png) |
| iPhone 17 · 402 × 874 -alpha -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/55c71e868666a53f705a11511030c824/phone-light-alpha-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/6ed4d64ff9558cf8142c20e8108e6efb/phone-dark-alpha-sites.png) |
| iPhone 17 · 402 × 874 -alpha -detail | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/26da8d33b1ebfd19bd0de7bc43a6fcdf/phone-light-alpha-detail.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/a2da4ce4e6ab8ee4aad72a5f20a46d1a/phone-dark-alpha-detail.png) |
| iPhone 17 · 402 × 874 -empty -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/f3ecefbec08de73dcf3ab35064d22b2d/phone-light-empty-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/98befa052623f555ca267352d0ed4b51/phone-dark-empty-sites.png) |
| iPhone 17 · 402 × 874 -loading -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/13fbdf8beabfbe63cd5101a0802c5811/phone-light-loading-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/18ef502e66dacb6e146e5f8bbc5816f8/phone-dark-loading-sites.png) |
| iPhone 17 · 402 × 874 -failed -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/c8d6c004abb3e7836beb341b38b65b5c/phone-light-failed-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/a893cc47ac02369ab3f5b5567d66738f/phone-dark-failed-sites.png) |
| iPhone 17 · 402 × 874 -stale -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/1cdbb8123ab0dda3b504e6d369d73c3b/phone-light-stale-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b6f8803cb6c5101856f45aada564f46c/phone-dark-stale-sites.png) |
| iPhone 17 · 402 × 874 -alpha -sites -installed | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/430cc01c989c338f0fe274ecb3188a53/phone-light-alpha-sites-installed.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b253cc44ac50489cf67b137b793a8dcf/phone-dark-alpha-sites-installed.png) |
| iPhone 17 · 402 × 874 -alpha -sites + AX5 and Increase Contrast | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/3fb54c846f0e4df82ff98c47104ce159/phone-light-alpha-sites-ax.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/7a2c8e791adafbe2dd9b71851e7744e0/phone-dark-alpha-sites-ax.png) |
| iPhone 17 · 402 × 874 -stock + AX5 and Increase Contrast | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/740ad205fc7cf60fd945b740c32dcdab/phone-light-stock-ax.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/41ded0697e12975355945fcb20eead46/phone-dark-stock-ax.png) |
| iPad mini · 756 × 1158 -alpha | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/749c6b9c06896379b9cdbf9f245276a8/mini-light-alpha.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/39767384475d90a86267c4289ff5dd6d/mini-dark-alpha.png) |
| iPad mini · 756 × 1158 -alpha -narrow -sites | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/a7e29ec08db723a8387e1c5cca6d35f7/mini-light-alpha-narrow-sites.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/693cb5769fef78c5f7df1fc0014fe0a5/mini-dark-alpha-narrow-sites.png) |
| Pro 11 · 834 × 1210 -alpha | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/ad0f9dc5a1de04052fd5a780d6450f22/eleven-light-alpha.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/46a1fccd5ec1608b0896914bbff3a5e1/eleven-dark-alpha.png) |
| Pro 13 · 1032 × 1376 -alpha | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e374493cf55d51d18697da34cd565afc/pro-light-alpha.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/728e158810785da9c1c596f4636b42b1/pro-dark-alpha.png) |
| Pro 13 · 1032 × 1376 -stock | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/cb54241d72c7b7a3cca136928c5e70ef/pro-light-stock.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e35a93f7d403005ed30724868e1a16a9/pro-dark-stock.png) |
| Pro 13 · 1032 × 1376 -alpha -installed | [Light](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/c92aefac22f9700913c46d6afdba4701/pro-light-alpha-installed.png) | [Dark](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e2a151669f08b3d367acb5625bb574d6/pro-dark-alpha-installed.png) |

## Replay

Use XcodeGen and Xcode on macOS. From requirements/prototype/Glass, set PHONE and PAD to booted 27.2 simulator IDs. Use the phone for the full journey and mini for the tablet and constrained-window cases. Leave the software keyboard connected to the simulator. These run separately because the navigation structures differ.

```sh
xcodegen generate
swiftc -parse-as-library -swift-version 5 PagesStudy/Store.swift Checks.swift -o /tmp/pages-checks
/tmp/pages-checks
xcodebuild test -scheme PagesStudy -derivedDataPath /tmp/PagesStudy \
  -destination "platform=iOS Simulator,id=$PHONE" -parallel-testing-enabled NO \
  -skip-testing:StudyUITests/Study/testPad -skip-testing:StudyUITests/Study/testNarrow
xcodebuild test -scheme PagesStudy -derivedDataPath /tmp/PagesStudy \
  -destination "platform=iOS Simulator,id=$PAD" -parallel-testing-enabled NO \
  -only-testing:StudyUITests/Study/testPad -only-testing:StudyUITests/Study/testNarrow
xcrun simctl install "$PHONE" /tmp/PagesStudy/Build/Products/Debug-iphonesimulator/PagesStudy.app
xcrun simctl launch --terminate-running-process "$PHONE" org.example.PagesStudy -alpha -sites
xcrun simctl io "$PHONE" screenshot /tmp/pages.png
```

Change appearance with simctl ui and restore it afterwards. No arguments starts on stock. Use -remote with -alpha to show remote loopback, -detail for Atlas, -long to scroll and -events to enable Shift-Command-U for a simulated external update. Shift-Command-F searches and Command-N starts publication. Use the test tube in Pages for failed reads and provider changes. Loading is held for inspection. Each launch resets data.

## Evidence by task

- **Capability.** On stock, [Settings](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/f5b8068e068b4d58789e313a7af13d7a/shot-settings.png), [Server Log](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b46994b583b88ca199291f2d8a1b4db3/shot-log.png) and [Sites](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/9a27c67e0a56fbc1b8b3d6765ef9aa6e/shot-unavailable.png) explain the limitation. [Remote Alpha](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/0fe0aec5d3c9f915100abeafc7587c08/shot-remote.png) withholds Open.
- **Inspection.** Search for [Atlas](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/11b27bc2417dd18a8dd0b5e480f6fc03/shot-search.png), [inspect the folder](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/94c824fefa704d73e8201c0ccf508204/shot-detail.png), [preview](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/09cda71c8ef90bf5d956404cb3c3793c/shot-preview.png), then [cancel removal](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/60ed32a7583eed23bcd7c8bb5d70c260/shot-confirm.png). Backgrounding also [disarms removal](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/20142b9b0f7b46c611e7ead31265a553/shot-return.png).
- **Recovery.** [Folder refusal](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/7563a4dda974d73724a50f3c79625089/shot-folder.png), Keep Editing, [port refusal](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/8e06d21c8113961155c22391abc08b02/shot-port.png), double-tap Add, [publication](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b4594ddf258031d31068a2286e51790a/shot-published.png) and [confirmed removal](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/fc0e53864ce5382edf4872c4262c42e4/shot-removed.png). [Failed refresh](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/87b339a1299c8a0a36ed2b98bef75282/shot-known.png) keeps Atlas. [Retry](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/4158a02050de627ca30a49234aa2609c/shot-refreshed.png) restores Add.
- **Focus.** [Start](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/aec60cdb642e6c1139588a1b1818afac/shot-origin.png), [focus](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/63b3046fdcca68a4ae97c7f192cbc883/shot-searchFocus.png), [Garden](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/100b0f8f903db635ff071e5cdcf73383/shot-result.png), simulate replacement, then [type another letter](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/60a517f1fbf8e222eb2b76b14361cdf0/shot-external.png). Add, type Maps, [move left](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/0c2caafd40dd063dc992d643d183f06e/shot-before.png), [rotate](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/946f1cbe0cb08ce2e3457d4701820ecd/shot-rotated.png), type 9 and [return from Home](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/14e615a4f6a2d155972ff3c9932a999e/shot-resumed.png).
- **Scroll.** Compare [top](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b09826c9e6abc2674925607db00d684c/shot-top.png), [edge](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/d73f0a0f9fd6e3377546fc45db01750d/shot-scroll.png) and [last row](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/8a89d7d7603ef0f37cc73a412816970a/shot-end.png). [Narrow detail](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/1248abe49dd1c46332214bf30f32329f/shot-smallDetail.png) scrolls to [Remove](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b1472c1ad4d762b7cc9f44cdac1fde3c/shot-smallScroll.png).
- **Tablet.** Mini switches from [missing Garden](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/5b0a79d57b91622e0f5e9945a094d46e/shot-garden.png) to [Atlas](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/33c44b1645610e87e24f9cc40c8b1ebc/shot-atlas.png). [Landscape](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/6e02011f0fa84c37fc4edc837de70d4e/shot-landscape.png) reveals the sidebar and [search](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/774e364dda4067fd42bbd9e8812121e8/shot-filter.png) clears hidden detail. From [Settings](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/58e500e13242b39cb128ae025264736e/shot-settingsOrigin.png), Command-N, Map, /srv/demo, Next and 8811 open [the new site](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/8701a1c766f7a614b1a7feaddc212bcb/shot-settingsResult.png). XCTest stores landscape PNGs in the device’s portrait pixel orientation.
- **Menu and first read.** Open and dismiss [the mock menu](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/52a734807dd887dc98a0ecd4970c5020/shot-menu.png), retry an initial failure, return to Pages and [reopen Sites](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/e8c23b4434a15bb1720a8ecdb332761e/shot-retry.png).

[Scroll in motion](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/466f5ae332431c605086e94c30857026/scroll.mp4) and [keyboard transitions](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/54b9962c905184c2c183e21007833a2c/keys.mp4) are short excerpts from the phone simulator. Watch the last row clear the capsule and the toolbar follow the keyboard. The software keyboard briefly retracts during a simulated shortcut before accepting the next character. Check this on a device.

### Measured contrast and input

[Samples](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/14f234f63abf2dbde7531df698f98a73/contrast.txt) use [sRGB pixel sampling](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/ba85434b1b2ffe700430d65330d3ba79/measure.py) on simulator PNGs. Each rectangle compares the dominant fill with the highest-contrast ink occurring at least ten times. These estimates flag risks. They do not establish compliance.

| Phone, standard text | Light | Dark |
| --- | --- | --- |
| Name and missing status | 21.0 | 17.01 |
| Source folder | 4.00 | 5.20 |
| Address | 3.52 | 5.26 |
| Add over plain content | 3.30 | 5.04 |

Add over the fifth row measured 3.46 in light appearance. A refusal message measured 3.20. For owner review, try primary text for paths and refusals with a red field symbol. Evaluate a deeper shared blue for small light-mode actions against a proposed 4.5 target. No token changes. At maximum text, content scrolls and long addresses wrap. Check reading order and reach on a device.

[Model checks](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/31271d1fe617d65863319c8329cdd0a3/model.txt) run [separately](../prototype/Glass/Checks.swift) from [iPhone interactions](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/9dca13e1f44ea19fcc5a496346ae1866/replay.txt), [the repeated phone cases](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/b08a4c5f08e9ae1eefdcb14d5e54829d/again.txt) and [mini interactions](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/ec35c182d87d8ceceb5e9fcbcc2f9f2d/tablet.txt). The [latest tablet selection](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/4b7b4741dc8dc4e36b08f0a5acf38627/outside.txt) and [phone scroll and typing](https://gitlab.beluga-sirius.ts.net/-/project/96/uploads/5519dc961bf0b50156305b5cfdb4c4fb/signed.txt) were also checked. The first phone trace includes a failed lookup for the initial retry button. The targeted repeat uses its visible label. The motion and interaction evidence spans review iterations. See the draft MR for individual findings, corrections and retests.
## Review limits

Only the coordinator and one local Opus designer reviewed the proposal. Fixture and automation results are separate from representative user outcomes. The single-scene setting was verified in the built Info.plist. Still open are VoiceOver announcements, reduced motion and transparency, physical keyboards, selection and IME, long-path wrapping, extreme text sizes across all states, real multiwindow resizing, provider grants and on-node address handling. No persistence is implied. Five representative sessions and owner decisions remain outstanding.
