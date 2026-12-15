# Apps review evidence

This is an engineering review for [#4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/issues/4). The [proposal](liquid-glass-proposal.md) and [task brief](liquid-glass-brief.md) sit alongside the [current requirements](../index.md). The installed layout in #2 remains the target. Theme choice belongs to #3. Participant evidence and product decisions in NEOC-580 are still needed.

## Compare Home

There is no separate approved card for Apps. The left image uses the shipping Framework7 build at `040e263` in WebKit with an emulated 402 × 874 viewport and modelled top and bottom insets. The two native iPhone 17 images use the same 15 apps and the same proposed dimensions. The middle one isolates the opaque material fallback. Images are unedited captures on GitLab.

| Current Home | Opaque comparison | Proposed Home |
|---|---|---|
| ![WebKit](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/045b2e9cef1e7fd63aa3d2993952e6cd/web-402-home.png) | ![Opaque SwiftUI](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/9400ca400ef76766e663115102d3f12a/phone-opaque.png) | ![SwiftUI](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/9eb2777ed24623a466b7b4a0310a5028/phone-home-light.png) |

| Desktop and iPad | Proposal |
|---|---|
| ![WebKit desktop](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/91973545340c5088b2f2285ec406c338/web-1200-home.png) | ![iPad mini](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/961083298e5e17080f41ee06c8677d6e/mini-home-light.png) |
| ![Desktop menu over fixture](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/4ebc7b9cca7826c3fbda5d909c8e4ebd/web-1200-menu.png) | ![iPad mini menu](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/e68dc09288083979ab6729056b82edf5/padmenu.png) |

The desktop and tablet keep the grid and Search together. On iPad, six columns fit the full catalogue in three rows. The narrower tablet windows make a 44 pt layout control and unambiguous title important. The desktop web fixture deliberately puts a white document behind the dark menu. Its low contrast warrants testing a more opaque popover fallback on mixed surfaces.

Other views include [320 × 568](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/003c4349189080cab55ad542c75486fd/web-320-home.png), [360 × 680](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/84a4ffa13210c3e96df1273e94d4e7c5/web-360-home.png), [phone menu](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/e19125db3756950a8f5dc366d2801c12/web-402-menu.png), [native dark Home](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/1d45ea71691ce1f41ff25399bce1d6a8/phone-home-dark.png), [light wallpaper](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/ac442499560e1d83d995daabf4a77b24/phone-wall-light.png), [dark wallpaper](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/65c5a633b02a4badd3b2b8c0d37f73e4/phone-wall-dark.png), [loading](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/acce4cfaa6d8df6829ec7c7cb5b37a42/phone-loading.png), [empty registry](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/5bb7ac30d9c517f29f9559aa30d8a6f3/phone-empty.png), [offline](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/047905cbde9916e1811f9864d0e9878c/phone-offline.png), [failure](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/83e8f77398f3778e83f90de4d7cc6e2e/failed.png) and [maximum text with Increase Contrast](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/352adcc3861ef7127609285757494799/phone-ax.png).

## Repeat the review

Use Xcode 27.3, XcodeGen and iOS or iPadOS 27.2 simulators. From `requirements/prototype` run `./run.sh "iPhone 17" -reset` or `./run.sh "iPad mini (A20 Pro)" -reset -open notes,calculator -layout notes:left,calculator:right`. Reuse the launch arguments from the brief. All 17 model checks passed separately with `./run.sh --checks "iPhone 17"`. The fixtures use local UserDefaults. Enter sample text only. Pass `-reset` for a fresh desktop.

The independent harness compiled these Swift files as a separate Swift 6 simulator target. It drove real controls with XCUITest and left animations, keyboard and hint timing enabled. It did not use `-uitest`. The tap sequences below can also be repeated manually.

| Device and check | Observations |
|---|---|
| iPhone 17, description search | Type [xxxyyy](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/3fc14fd89ee4946190338359e3e865b6/zero.png), [clear](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/ff26ade886da4b71aa91ca13a24da28a/afterclear.png) and type [pinned](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/56387042560b2963fbe1c0a4f6602a7d/result.png) without refocusing. Tap Notes, [write](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/f02c88bc6a4d69243f6230d6c05b0fcc/draft.png), [rotate](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/35d82e63f9c185b0e13abaf9013be9ea/landscape.png), wait past the fade and open the [menu](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/5d331bf1f993954299f6cbed7b52d047/landscapemenu.png). Choose Home Screen, scroll to Notes and reopen it. Check the original draft and Loaded once. |
| iPhone 17, keyboard | Type pinned and Return. Open the [menu](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/dedb176daf52aed93f903809ce18baa0/menu.png), reload, check Loaded 2 times, close and check Home. Compare [light](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/1fcc234d6b4e1c646ba2ea590f8cea45/phone-notes-light.png) and [dark](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/8b2cd80af80abe8b836f21534a62a240/phone-notes-dark.png) shared frames. |
| iPhone 17, legacy | Enter Buy pears in [Tasks](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/60b0a2173938a8b9d617a50d0bea66c7/legacy.png), go [Home](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/3e8eb30231e06b11344a3cd57ca9f66d/afterhome.png) and return. Choose Close Tasks and [cancel](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/ed24268a6a93f32679a946f85c1d270d/confirm.png). Check the draft, the keyboard and both menus. |
| iPhone 17, recovery | Try Again after the failed registry. Double-tap Calculator, enter 7 × 6 =, go Home and reopen. Check [42](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/eaedca7adddc1fe5b76a07295141fb42/answer.png). |
| iPad mini, window target | Open [two windows](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/f266602a31163817d609f4523e73fdfd/cascade.png), assign Calculator right and Notes left. [Reload Calculator only](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/b50901a6729cb1786dd93edf19a16719/split.png) and relaunch the shell. Check retained Notes draft and right-hand geometry. Compare [light](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/8df811796bf9923f67cd6f12ddb0762e/mini-split-light.png), [dark](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/aa620210a70f69f5dda455dbdcfa9668/mini-split-dark.png) and [dark Home](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/d291bc8d7c40cf5dbf938b2d4ff78e01/mini-home-dark.png). |
| iPad mini, gestures | [Open Notes](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/7017d4b2472db439656c4526b893519c/float.png), [resize](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/4aab8a2a8314e5af190c3ad1b0fad9fc/resize.png) from its lower corner, then drag the title bar to the right edge. Check the [snapped frame](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/f38eecc268f09f11c1446d22464fa90b/snap.png) and removal of the grip. |
| iPad Pro 13-inch, visual review | Inspect legacy and participating windows in [light](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/8b04a3acb39e16f07abef61ee28a3359/pro-windows-light.png) and [dark](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/1048da36dcf2fc1155cdd9dd9c6a2825/pro-windows-dark.png). Compare a quarter and a half in [light](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/155b0ab561bf3f15488b2c1307aa0209/pro-quarter-light.png) and [dark](https://gitlab.beluga-sirius.ts.net/-/project/89/uploads/a6ce524647947e442334250aa7e3d3c7/pro-quarter-dark.png). |

## Shipping host

In each engine, serve the Vite build with the route handler in `tests/browser/launcher_fixture.py`. Supply the fifteen product registrations from their respective GitLab main branches, using fixture URLs and the Notes frame opt-in. The registration names, colours and descriptions are reproduced in `Model.swift`. At 320, 360, 402 and 1200 CSS pixels, clear a zero-result query and submit “folders, pinned”. Check activeElement on the window button. At the three phone sizes, return Home, reopen and rotate. Both WebKit and Chromium focused the button and reported one Notes document load throughout the phone path. These are browser fixtures. They do not verify Safari installation or native iframe behaviour.

Computed styles in both engines show the filter described in the handover on the input and inner popover. The opaque input fills were #f5f5f7 and #29292e. The dark inner popover used 97% alpha on phone and 50% on desktop. Confirm the *visible* drag preview separately. The hidden snap node differed between engines. Preserve the shared frame opt-in, one shell-owned top and horizontal inset, app-owned bottom inset and independent status surface. Verify visually on a provisioned phone before porting.

## Rendered results and limits

All four phone and two mini XCUITest paths above passed. The Pro comparisons were visual. The phone Search frame measured 308 × 48 pt with text, beside a separate hittable 44 × 44 Clear target. The shell menu trigger measured 88 × 44 on phone and 44 × 44 on mini. Mini’s layout choices measured 63 × 44 each, with 48 pt action rows. The legacy app menu measured 44 × 44. AX frames are evidence of these specific controls only.

For the iPhone captures, sample the placeholder at x 68–156 and y 794–814 pt and the Containers caption at x 280–352 and y 157–174. Compare the 12th brightest pixel (12th darkest for dark ink) to the median luminance pixel of that region, using sRGB relative luminance. These are indicative measurements of rendered pixels, including shadow, against a gradient. They cannot certify minimum contrast.

| iPhone sample | Placeholder against field | Containers against wallpaper |
|---|---:|---:|
| Reference, light appearance | 9.98 | 3.86 |
| Reference, dark appearance | 6.51 | 3.86 |
| Light stress | 10.35 | 2.61 |
| Dark stress | 8.39 | 8.46 |

Retain a conservative field tint. White captions over pink remain a contrast risk. Seek a product decision on darkening the brightest wallpaper region or switching caption ink by sampled luminance before changing approved tokens. At maximum text with Increase Contrast, Search switches to an opaque surface and the grid uses two columns. Long labels hyphenate. Test whether a one-column alternative improves scanning.

**Decisions and follow-up.** Approve or reject Search at 48 pt and up to 420 pt wide (web 44 and 320), larger tablet tiles (72 vs 64), explicit tablet Home in the menu, a leading landscape title, the open marker and a destructive-action alert. Confirm how to restore focus when a tile disappears. Keyboard-origin fallback to Search remains the web requirement. The demo does not poll a live registry, embed production apps or determine unsaved state across origins. Treat the alert as conditional on a future app contract. Controller and keyboard actions inside every hosted app still belong to the app.

VoiceOver, physical keyboard routing and focus rings, Reduce Transparency, live Reduce Motion, narrow native iPad windows, 360 pt native layout, repeated interactions within the menu dismissal delay, interrupted drags and the installed PWA need separate verification. Browser checks at small sizes are distinct from native tests. No participant outcomes are claimed.
