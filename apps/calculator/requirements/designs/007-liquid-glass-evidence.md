---
type: design-evidence
status: "PROPOSAL"
---

# Calculator review evidence

Read the [proposal](005-liquid-glass.md) and [task brief](006-liquid-glass-brief.md) with [issue #2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-calculator/-/issues/2). This is an engineering review. Five or more participant sessions and a product-owner decision on the portfolio packet in NEOC-580 remain open. The existing [requirements](../index.md) and accepted visual references remain in force.

## Compare the same calculation

All three columns show 144 ÷ 12 + 3. The caption omits the equals sign. Use the answer’s right edge and the spacing above the keys to compare the same hierarchy. The middle column is the current standalone WebKit page in a simulated viewport without device chrome. The right column is SwiftUI on an iOS 27.2 simulator. All captures open at original size.

| Approved card | Shipping UI | Proposed native study |
|---|---|---|
| ![Phone card](images/approved-os27-iphone.png) | ![Phone browser](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/5a5d7632366a785862b3b1d81d9d4ca4/web-402.png) | ![iPhone 17](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/2705a859b657c4f4d1098323c6b3fa17/phone-answer-dark.png) |
| ![Tablet card](images/approved-os27-ipad.png) | ![Tablet browser](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/4e28275b244a3dd81953f41c58494682/web-1032.png) | ![13-inch iPad Pro](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/3387f067a746fe6e8b678f91a0690062/pro-answer-dark.png) |

The card fixes the position of corrections, the operator column and the low, right-aligned reading order. Story 001 still names dark slate. The shipping [Phase 2 brief](phase-2.md) uses adaptive surfaces, circular keys and shared blue. Confirm that conflict explicitly before amending any acceptance text. The new proposal keeps Phase 2 colours. In the tablet reference, “centred” means horizontally centred. Large screens preserve space above the display.

## Simulator gallery

| Device | Standalone | Installed frame fixture |
|---|---|---|
| iPhone 17 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/ff2baf93fdee9a8814313eb2d3274bc8/phone-answer-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/2705a859b657c4f4d1098323c6b3fa17/phone-answer-dark.png) | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/edd654563fd2d8ea24061a917d3efb12/phone-pending-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/b9174eba4c61e0016961280b7a2b51f0/phone-pending-dark.png) |
| iPad mini A20 Pro | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/b16b2589320f2f7eae1c8f6e9af8294f/mini-answer-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/6db88dd652b1e845bca3ff7b9c7f9577/mini-answer-dark.png) | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/9cf692353519780809c2d3b97ee6a86b/mini-pending-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/294a876b1f0e052a490044c8bd7f4871/mini-pending-dark.png) |
| iPad Pro 13-inch M5 | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/6eca66dc509a0c94a678c0eb3f617fdb/pro-answer-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/3387f067a746fe6e8b678f91a0690062/pro-answer-dark.png) | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/442bdf280d86a78b35dec17b2a087c71/pro-pending-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/8be03c56308c4509e5bf9f60c80a6e76/pro-pending-dark.png) |
| 360 × 420 fixture on mini | The fixture constrains the app inside the simulator. It does not resize the iPadOS window. | [Light](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/dc03cc97b1cccc79d7ef05854e1c511a/mini-narrow-light.png) · [dark](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/669726d1318333641a7d3d41f26206f2/mini-narrow-dark.png) |

Other checks include [launch](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/a8fc57cd2259290b0d6f70af884402de/phone-launch.png), [long entry and caption](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/ece13be1e50ee49e163474d3aee4b040/phone-long.png), [error](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/5ec181c32c896205505c66a782b3d70a/phone-error.png), [maximum text with Increase Contrast](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/96b42cd6231b779a3e09a521f3b27dac/phone-ax.png), [error with those settings](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/8771c022836e15de5e542dd58b4c4ef2/phone-ax-error.png) and the [opaque comparison](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/b7093a9c8adf8699badb7bb7a5d770f6/phone-opaque.png). For a controlled material comparison use the light phone result and the opaque result. Look at the perimeter of the group while the digits, alignment and blue operators stay constant.

## Replay the interactions

Use the [brief](006-liquid-glass-brief.md) for launch arguments. Run `SIMULATOR='iPhone 17' bash requirements/prototype/CalculatorGlass.sh --selftest` with that simulator booted. Remove `--selftest` to use the calculator. The [review harness](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/44f2e5587551b5d1771929ebf32ac7ab/calculator-review.zip) builds the same Swift source in a separate simulator bundle with XcodeGen. It drives controls through XCUITest and exports screen captures. Xcode 27.3 (27C47), Swift 5 language mode and iOS and iPadOS 27.2 ran the study. Keep Xcode’s simulator animations enabled.

| Interaction | Replay and observation |
|---|---|
| Touch on iPhone | Enter 12.6. Backspace, 5, sign, %, equals yield [−0.125](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/2c4fa9713c2d5e41561ca20f6bcc105e/touchpercent.png). Multiply by 4 gives −0.5. [Division by zero](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/d69d168520df7fd9f6894e6806496766/toucherror.png) keeps the working. 7 × 6 + = drops the trailing operator and [shows 42](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/ce996f85048b6c4c9cfafd9c23c77e8e/touchrecover.png). Plus, 9, C retains the selected Plus and 42. AC resets. |
| Keyboard on iPhone | From 12.6 use Tab, Shift-Tab twice, then Space on [Backspace](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/621b42b148156b6ea48eefd76d885670/focusdelete.png). Type [5](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/03e0918a931486772fb08081a578527f/typed.png), n, %, newline. Confirm −0.125 in both lines. Continue with `*4=/0=`, see the [same error](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/bc9fff190d2d027d6ff80da2b0f688ec/keyerror.png) and recover with `7*6+=`. Two Tabs and Space reset. In a fresh window two Tabs focus [sign](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/514691e7aebba898aab5576d3bebef74/tabportrait.png). [Rotate](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/fa9515ac0736ff30adf8c7b33dcaf87e/tablandscape.png) and press Space to turn 23 into −23. |
| Interrupted requests | Use `--fail-once` with 7 + 1. Equals [keeps 1 and 7 +](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/28f5ccad3b7eef5d7b16e1260f6fe574/retry.png). The next Equals [shows 8](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/65a2bb2a737d9f81d62cbcfe5b1c7e86/retried.png) and removes the notice. Three double taps enter 112233, then +4=×2= gives 224474. A separate run delays Equals 4.2 seconds, queues +2, goes Home and reopens to 42 + 2. Equals gives 44. Close during a delayed calculation and reopen to 0. No late result. Reload after a new entry resets to 0. |
| Installed frame | From [42](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/161e0e4cd47ab74d8d2c453ad3c8e0cb/phone42.png) enter +9 decimal. [Rotate](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/e758b1cd27a89e3d3e41957e91deb483/rotation.png) during entry, [open the menu](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/291e627e5173250b7bafead11ace9b3c/windowmenu.png) after the dots fade, go [Home](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/9b3cd6e719ffcf5e0149a8746c1acc9e/home.png) and reopen Calculator. Finish with 5 and Equals for [51.5](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/5e630da81ca6f0bef7de5ac5ee1324f0/restored.png). At [12 digits](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/bcf6f2966eb6be0afafa1be0db0e6267/longlandscape.png) delete one digit and evaluate. [Division by zero](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/8bdf5450f9e8ffb6d640279ef684302b/errorlandscape.png) still fits. |
| iPad mini | An installed [13-digit attempt](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/9063b8b9748e4af74a76a457e0b87e33/narrow.png) kept 12 digits. Backspace and Equals gave 12345678901. Tapping the upper left corners of 7, 8 and 9 entered 789. [Menu](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/2a358d191fe23532c00e45005943d93c/padmenu.png) → Home Screen → reopen kept 789. At the standalone minimum the [temporary failure](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/d4cf7e16b8521ddf54f36125559c6ec0/minimumretry.png) cleared on retry and yielded [123456789024](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/09f5b5725f0054ee322f6885e417ea1d/minimumresult.png). Rotate with 200 + 10, then % shows 20 and Equals gives [220](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/c9687ba51d17713bdf39eb001ca9e3bf/padlandscape.png). |
| Light landscape on both devices | After [phone failure](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/ae597189272103b235aacc446f4c086f/iphonelightretry.png) or [mini failure](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/4ef99973b149495b6ce00cb7a724f1ab/ipadlightretry.png), retry to 8. Use the [phone](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/a24a5c40c484e9339b87e0b0a4cce687/iphonelightmenu.png) or [mini](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/035e05ff4720626087b3952cd1c7db24/ipadlightmenu.png) menu, go Home, reopen and type `+3=` to get 11 on [phone](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/9d31a5b652ea362e40dab907295f223d/iphonelightanswer.png) and [mini](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/e08769de92f08d0f20abfc29b8a70c6d/ipadlightanswer.png). |

All 16 final XCUITest runs passed, 11 on phone and five on mini, including the two light reruns. The 13-inch gallery uses simulator launch states. Landscape images use the screen capture in display orientation because a capture scoped to the app cut off landscape on this runtime.

**Keyboard limits.** The simulator test runner’s direct Backspace, forward Delete, Escape and Return constants did not send those key-down events to the prototype. The scenario used Space on the focused Backspace key and a newline for Return. The direct HID mappings have model coverage. Verify these on physical hardware. During independent review a diagnostic copy showed that the original SwiftUI handler had also received the unshifted 8 for asterisk. The final UIKit route handles the shifted operators.

## Measurements and review limits

The repository script built and [launched the populated minimum](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/851f7dc21d2647d8a84726fa6de2c80b/script.png) on the mini. The same script reported **116 passing checks** for the local arithmetic, queue, key mapping, layout and colour calculations. These checks do not drive controls. The 16 interaction runs above used `8acf80a`. The follow-up adds diagnostic state and tests for Close. In separate temporary builds, deleting the post-sleep guard or the notice cancellation still passed the first 111 checks. Each removal now fails its own check. The rendered views and their interaction paths are unchanged.

XCUITest inspected all 20 accessibility frames and checked their hittability individually. The smallest dimensions in points were 77.33 × 77.33 on the installed phone, 96.67 × 52.67 in landscape, 75.5 × 49.5 in the standalone 360 × 420 fixture and 75.5 × 46 in the installed fixture. The frame target was 56 × 44. Each popover row was at least 220 × 47.67 after rounding. The narrow corner test taps 8% in from either top-left edge of three cells. It does not certify every pixel.

| iPhone 17 rendered pair | Light | Dark |
|---|---:|---:|
| Result on page | 21.00 | 21.00 |
| Caption on page | 5.87 | 10.11 |
| Digit on face | 16.92 | 17.01 |
| Function on face | 12.41 | 11.35 |
| Operator on face | 5.57 | 6.67 |
| Selected Plus on white | 5.57 | 5.57 |
| Digit face against panel | **1.11** | **1.04** |

Ratios use linearised sRGB relative luminance. In the light and dark answer and pending captures, the harness takes a common fill and a near-extreme ink sample from inside each label. It samples the gap beside 7 for the glass underneath. For example, the dark digit fill is RGB 28, 28, 30 against a panel sample of 32, 32, 32. The dark faded dots in the 42 capture measured 9.47 against black. These are spot checks, sensitive to antialiasing. They cannot establish a minimum during transitions or over every background.

The grouped surface **does not fix key boundaries**. The edges are well below 3 to 1 even though all sampled labels exceed 4.5 to 1. Compare the Increase Contrast rim with a default rim before approving either. The phone’s largest content size and Increase Contrast together kept all controls, both lines and the full error visible in the inspected states. Type is capped. The maximum setting does not scale every glyph proportionally.

## Browser baseline

The harness serves the built Calculator from `aed2f85` and Apps with the shipping source at [040e263](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/tree/040e263795eb439754ccf1bc366ee1549a2a9e61) in an isolated same-origin Playwright fixture. It supplies the Calculator registry record and canned answers for known expressions. These are the Framework7 builds, without a live VOS API or physical device. Images below are WebKit. Chromium gave the same key geometry and computed backdrop filters.

| View | Smallest key in CSS px | What to look for |
|---|---|---|
| [Phone](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/5a5d7632366a785862b3b1d81d9d4ca4/web-402.png) | 81.25 × 81.25 | Large title above low grid. |
| [Minimum](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/4e55c496b3a5e74e9babc61aab1f9a36/web-360.png) | 74.5 × 51.8 | All 20 centres hit the intended button at 360 × 420. Last row ends at y 414. |
| [Tablet](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/4e28275b244a3dd81953f41c58494682/web-1032.png) and [desktop](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/e6ec047804e9e130732a5e526bab77f4/web-1280.png) | 104.25 × 104.25 | Both cap the grid at 450. Its share drops from 43.6% to 35.2% of the width. |
| [Phone in Apps](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/b5e4040a68f39149728b554a45aab6b6/web-402-frame.png) and [menu](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/631de4fd9b30f880b636e51573b1a87f/web-402-frame-menu.png) | 81.25 × 81.25 | Modelled 59 and 34 px insets. Top-centred 56 × 44 menu target. |
| [After Home, reopen and rotation](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/fc4a57b49bf0c56a8d6b4de2617aec8b/web-landscape.png) | 108 × 48.2 | One load. 15 survives. Multiply by 2 gives 30. Side cutouts and a physical gesture area remain unverified. |
| [Floating window](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/498222addf7993c2423a8c081dc78ae9/web-1032-frame.png) and [menu](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/35c7f28d4ba163e067cb5de0fa90eab6/web-1032-frame-menu.png) | 77.56 × 77.56 | Tablet keeps the title and narrows the keypad. The dark menu crosses a bright wallpaper. |

On the tall phone the computed `.navbar-bg::before` has `blur(2px)`. The digit, operator, result and window button have no backdrop filter. Apps sets `data-nc-frame` to `phone` or `window` in the Calculator iframe. The popover itself has no filter. Its `.popover-inner` uses `saturate(1.8) blur(16px)` in both engines with a 97% light fill or 50% dark fill. This does not establish native parity or sufficient contrast over all wallpaper colours. Retest bright patches and solid fallback before any port. The host owns these styles.

In both browsers a separate keyboard run entered 12.6, deleted 6 and typed 5. Two Tabs reached sign. Focus survived desktop, landscape and minimum sizes. Space, percent, Enter and ×4 yielded −0.5. [Division by zero](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/a89ea71f099f970375c85521733a619a/web-keyboard-error.png) left a legible reason. `7*6+=` recovered to 42. Escape followed by rapid `1+2=*4=` gave 12. The answers here are fixtures. This checks ordered requests, key handling, focus, display and recovery.

**A computed style that the opaque fill hides.** In the real launcher fixture, return 503 on `15 + 8`. At 600 ms both engines reported opacity 1 and `saturate(1.8) blur(16px)` on the Toast, despite its opaque `#303b4d` background. The keypad wrapper had no filter. The [WebKit notice](https://gitlab.beluga-sirius.ts.net/-/project/90/uploads/6b333e86af4f6d5890d85cb27ef750ae/web-tablet-notice.png) touches the working and temporarily hides the heading in this compact window. Test the proposed inline alternative before porting it. No shared components changed.

## Decisions still needed

1. Confirm which story text must change to reflect Phase 2 colours. Review the proposed panel against the no-panel fallback, especially the weak digit-key boundaries. Keep approved tokens unchanged pending the decision.
2. Decide the 520 pt cap, the side-by-side threshold, title alignment, menu fade level, sign shortcut and shortened failure wording. Check the small result during a notice with readers who use enlarged text.
3. Test at least five representative participants with the [task prompts](006-liquid-glass-brief.md). Record participant outcomes separately. No participants took part in this technical pass. Do not infer ease of use from pass counts.

The fixture never opens a software keyboard, has no selectable text or scrolling content at the supported sizes and has no live provider, agent controls or destructive data operations. A delayed operation retains the display and queues input. The network error is injected, not a live outage. Story 007 and the agent read-only boundary remain unchanged. Verify round trips and limits against the actual service separately.

Still open are VoiceOver speech and reading order, live Reduce Transparency and Reduce Motion settings, non-US and physical keyboards, switch control, native desktop and detached iPad window resizing, installed device insets, multi-window isolation, very long expressions and real-network timing. The 360 × 420 simulation and Apps frame are local fixtures. The browser tests model devices. Neither replaces validation on a physical host.
