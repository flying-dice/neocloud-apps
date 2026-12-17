---
type: design
status: proposal
---

# Containers · independent review and replay

[Design handover](005-liquid-glass.md) · [Participant guide](006-liquid-glass-brief.md) · [Simulator prototype](../prototype/ContainersGlass/ContainersGlassApp.swift) · [Issue #3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-containers/-/issues/3) · [Replay files](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/8f21cc54dd63d4b78b71acf2214c9560/containers-replay.zip)

Technical review by Codex, 16 December 2026. Draft review only. [Story 025](../stories/025-use-containers-on-neocloud.md) sets the provider boundary. The [approved design](003-neocloud-migration.md), [Phase 2](phase-2.md) and [portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) still govern shipping behaviour. No production change or product-owner approval. The pending portfolio decision belongs in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580).

## Reviewed side by side

Open any image at full resolution. The reference combines both devices. The two middle columns are unmodified Framework7 builds from [6d0276e](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-containers/-/tree/6d0276ea18358cbd799987375276cba67d2d995e) with local fixtures. The richer fixture explains why switches and logs appear in the card. The scoped fixture stresses a long image and provides no host actions. The native study uses seven synthetic containers to exercise search and selection.

| Approved | Shipping with richer fixture | Shipping with scoped reads | Proposed scoped window |
| --- | --- | --- | --- |
| ![Reference](images/approved-os27.png) | ![Phone fixture](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/b3af067e2fa2390e1b4de5e7c2d81b73/web-402-capable.png) | ![Phone scoped](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/58829a0b01d55621ace51773ee1c95db/web-402.png) | ![Phone study](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/82231e4b18a976607ec83a33fc98efdb/phone-light-base.png) |
| ![Reference](images/approved-os27.png) | ![iPad fixture](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/ad2555d29bece99c44ab9e5a8d40952d/web-1032-capable.png) | ![iPad scoped](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/ae3f790fe41389c63a30bebcc72d6e6f/web-1032.png) | ![iPad study](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c135ee55c859cd243245bd37ec82e9a2/pro-light-detail.png) |

The qualified window already has a bottom search field on phones and inline search on tablets. A read-only explanation sits above Logs and Details. The study puts the available details first and groups the unavailable operations below. Refresh stays visible after success. Compare the shipping [long image](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/253fa0c2c71ebb24dddb6a34af3cf375/web-402-detail.png) and [large desktop](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/944d5fc735811e13bf38febf56688e8b/web-1280.png) with the new inspector. Check for loss of required fields before any port. The shipping inspector includes creation time, image ID and security details beyond the sample.

I also reviewed the seven Containers screenshots from the local Phase 2 design library. Those references are outside the checkout. Phone inventory shows state with a word and symbol. The recipe collection pairs Search with Add even while empty. The iPad collection keeps code in a separate pane. Compare the [built 834-wide list and inspector](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/18abbd4368f722dd2ce3da6095d71a77/web-834.png) and [320-wide phone](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/14f7cfab516d80f6dd30fad93a11e1a9/web-320.png) with the study below.

## Measured in the web baseline

I built the pinned 9.4.0 Framework7 Svelte window and [Apps 040e263](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/tree/040e263795eb439754ccf1bc366ee1549a2a9e61) locally. The replay uses the real launcher and child iframe, synthetic registry and Docker responses, injected safe-area values, Playwright 1.58.0 and touch. It omits VOS, grants and real Docker. Screens below are from WebKit.

| Installed phone | Windowed tablet | Keyboard dismissal |
| --- | --- | --- |
| [Scope](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2c483a7b46dfd00ca77e5cc620ea5154/web-402-frame.png) · [Menu](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/42a2a9b6ed202305ae65fc7c3a75937a/web-402-frame-menu.png) · [After Home and rotate](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c36e20e7c2612431ffdeda14d736e814/web-landscape.png) | [Window](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/71be6c517a56a931ba6f2ab6eb4dccdb/web-1032-frame.png) · [Menu](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/57d2e5dbfe0682b54dc1b676852fa2d2/web-1032-frame-menu.png) | [Dismiss a changed recipe with Escape](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/a0fddc28a81615ff02fecaea8ce59b27/web-discard.png) |

- At 402 × 874 the launcher owned a 59 px top inset and the menu occupied 56 × 44. Home, reopening and rotating to 874 × 402 preserved the selected container, the uppercase image query and one iframe load. The 1032 × 1376 tablet used the window frame. Its menu measured only 36 × 24. The desktop Logs and Details tabs were 28 px high. Raise both target-size questions with the shared frame owners.
- The 370 × 44 phone search wrapper computed solid white and no backdrop filter in WebKit. Chromium computed 78% white with 20 px blur and 150% saturation. **The transparent input inside still computed 16 px blur and 180% saturation in both engines.** Increased contrast and reduced motion together left the input filter in place. Measure both layers and prefer a single material owner with an opaque fallback before porting.
- The read-only note on the desktop had a transparent fill and no filter. The tablet discard dialog used 75% white with 16 px blur and 180% saturation. Its safe action was 117 × 48 with a translucent blue fill and no filter in WebKit. Computed styles alone cannot establish optical parity with native glass. Check the real installed host, scroll edge and keyboard again during any approved port.

## Measured on iOS and iPadOS 27.2

I used the iPhone 17 (402 × 874), iPad mini, iPad Pro 11 and iPad Pro 13 simulators with Xcode 27.3 (27C47). Launch states came from a Release build. Touch and keyboard cases used XCUITest with the same fixture logic in a Debug build. All data is disposable. The tests do not use a Docker provider or an account.

| Device and state | Light | Dark |
| --- | --- | --- |
| iPhone inventory | [Populated](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/82231e4b18a976607ec83a33fc98efdb/phone-light-base.png) | [Populated](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/ec3109e883abeb88bb30bac10948ef8b/phone-dark-base.png) |
| iPhone inspector | [Details](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/80a69881958d166cbecd946889d91870/phone-light-detail.png) | [Details](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/7576bac7ed18b5c11774d6871fa4790e/phone-dark-detail.png) |
| iPhone with frame | [Installed](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/17ea9d1a4edfbf8e6e09accc7d4015b0/phone-light-installed.png) | [Menu](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/6802237c8201d7c1f9197f16c588570f/phone-menu.png) |
| iPhone landscape | [Inspection](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/457e4e03126de3b8725914a1f68f774c/phone-light-land.png) | [Inspection](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/698e14c727170cc3d4806ffc1676d168/phone-land.png) |
| iPad mini | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/574d1ebb3ec8ea1ca104ae48c8de60c3/mini-light-detail.png) | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/ed646d44e880d87e701997b08898ce2b/mini-dark-detail.png) |
| iPad mini landscape | [Inspection](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/6812b08b3d61054caf62961a1198ba45/pad-light-land.png) | [Inspection](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c29b45a850cfe645bcc39377e43db80f/pad-land.png) |
| iPad Pro 11 | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0582e91c1a6615c49fd6807dc2c3c68b/eleven-light-detail.png) | [Two panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/331aba24ea42d98d86978a736ec8ff6e/eleven-dark-detail.png) |
| iPad Pro 13 | [Three panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c135ee55c859cd243245bd37ec82e9a2/pro-light-detail.png) | [Three panes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/477ab4a4c46f6f031cf662d2b017718f/pro-dark-detail.png) |
| Frame fixture | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/d9b2eb7ce4902354feae74cc9eec27b2/mini-light-installed-detail.png) · [11](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/fb0d593c6973b913f5b102752610a328/eleven-light-installed-detail.png) · [13](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/e03e680b980536a72e4ddf6e5569e9f6/pro-light-installed-detail.png) | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/65e88295f16ea505bf99271caf889562/mini-dark-installed-detail.png) · [11](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/1ba129ffed90547b7743d178a33da503/eleven-dark-installed-detail.png) · [13](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c82c189aa2ef996bf37b9b773c04909c/pro-dark-installed-detail.png) |
| Recipes | [Phone](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/e6753ecf94750b9353af1ae93e37acd9/phone-light-recipes.png) · [11](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/37d6a1d3f68e50e8270efbdb6e2e9032/eleven-light-recipes.png) · [13](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0b146078b24d9e03767515d188320f0b/pro-light-recipes.png) | [Phone](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/e6bf421e1e7a266ffb189eb92db9f766/phone-recipes.png) · [11](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/3f48dd9a5f65f2f44408412116fe5cd8/eleven-dark-recipes.png) · [13](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2268f41dbd4e397600180ab4b46387cb/pro-dark-recipes.png) |
| Simulated 360 × 420 window | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/7d0b69dc6a24d47cbf4b996007cf1209/mini-light-narrow.png) | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2b87362601c1e6a1bbded5da58821ce1/mini-dark-narrow.png) · [Phone](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0d3854b8cea9f6f85d1f5d93a1852f99/phone-dark-narrow.png) · [Detail](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/a8feb3c2e7ef197b4db16463a278bd06/phone-dark-narrow-detail.png) |
| Simulated 320 × 568 window | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2c34a50f79070c85c25fb6fb4b8de99c/mini-light-small.png) | [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2e2137db722c7df071a0647cb4b6598c/mini-dark-small.png) |
| Maximum text and Increase Contrast | [List](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/51634b6ffcaf6ec66e0f27934162e1a6/phone-light-contrast.png) · [Detail](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/a9ec8b046587ac69aabb6868b0d81a8d/phone-light-contrast-detail.png) | [List](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/5d5425cbdd2038d234d4121186817835/phone-dark-contrast.png) · [Detail](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/7fc0d7b1a81e2beb02333eb954f11beb/phone-dark-contrast-detail.png) |

The mini portrait and 11 preserve the 320 pt collection beside inspection. The 13 follows the iPad card proportions, with three panes like the browser desktop. Phone landscape fits the two-pane layout inside the side insets. The fixed-size windows are centred fixtures. The installed control in the study illustrates an interaction. The real launcher owns its placement. System bars and Copy icons stay visible with maximum text. Large values need vertical scrolling and IDs need horizontal scrolling.

**Scope states** · [Launch and loading](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/75b3f8272dafcdb7f497059ed9344541/phone-light-loading.png) · [Empty scope](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2b424ae43086003e6948b48f63e828f1/phone-light-empty.png) · [Failed request](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/38b6cfc3ba5180a4fd598c7a816843cd/phone-dark-failed.png) · [Unavailable](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/1eeba8f9b27c5ca8c77057129980e64e/phone-light-down.png) · [Persistent outage](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0d71e6a6f03a53df542f45508cd54adc/phone-dark-downstay.png) · [Recovered](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/a32cfbd0edbce20ca47302a492331f75/phone-recovered.png)

## Interaction record

Read the named cases in `tests/Check.swift` in the [replay archive](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/8f21cc54dd63d4b78b71acf2214c9560/containers-replay.zip). All 15 phone cases and seven mini cases passed individually in dark mode after the Filter retry below. The live rotation test passed again in light on both devices. The screenshots are observations from these scripted journeys.

| Journey | Steps and result |
| --- | --- |
| Search and disappearance | Launch `vanish`, enter REGISTRY.NODE, submit, select the long row and refresh. [Search](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/34e0ee9610a6d02a06de63f129d88fb9/phone-search.png) · [Identity](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/57f7080cefb85f1ee665e73705a1b41c/phone-long.png) · [Named loss](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/1d1215e11ae0010edf600b8dcfbe0e11/phone-gone.png) · [Dismissed](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/889ea59c629d42d728d589a6d2c22ea0/phone-dismissed.png). Selection clears without substituting another container. |
| Provider | With `down`, tap Refresh and find app-gateway. With `outage`, refresh from an open inspector and verify both inspection and previous rows disappear. [After loss](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/bf79e802a8d78098fe6de5228cc4dc74/phone-outage.png). |
| Delays and context | With `slow`, select app-gateway, rotate, select cache then index-worker, press Home and activate. After portrait returns, index-worker remains selected. [Home return](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c72ea0a2a8657d16ee176d9d8017cb6d/phone-return.png) · [Portrait](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2967a14e5415b4469c1fab498809646e/phone-upright.png) · [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/70d06d8432aa0d9219bbc4f14b9e393b/pad-return.png). |
| Filter and search | In landscape, choose [Paused](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/03164d79adf2e08c5c4585eebc62dc37/phone-states.png) and verify the [hidden selection](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/59a47741740dff3eb4c9f7cfb0854557/phone-paused.png) clears. Choose metrics, restore All States and verify metrics stays. Select app-gateway, search postgres and confirm [no stale inspector](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/28f237c8c33d549c29499d0cea18b12d/phone-query.png). |
| Refused save | Supply review:2 and FROM demo. [Draft with keyboard](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/eeefc8bb491a09544467f0fdd0ef33c9/phone-draft.png) · [Error and text](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/f98a64e5024f871712743fc756d99314/phone-refused.png) · [Keep Editing](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/e744b1a3d2164180baac5d9f1bb3f962/phone-discard.png) · [Retry](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/367327f658d105e37cb471a82cd18e6b/phone-saved.png). Rotate and return through Home before retry. Reopen Edit to verify both fields. [mini refusal](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/d816a01e9d8d237fe0525202aa8bfee3/pad-refused.png). |
| Removal safety | Choose tools:1, [cancel](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/b4ac6da28f260f5682f4e0e63e53ad80/phone-remove.png), select the second recipe, request removal and go Home. Activate, verify the old prompt has closed, [ask again](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/65c7c6b710bd338eb6a0f35c751ef26b/phone-confirm.png) and confirm. [Only tools:1 remains](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2fc54697034b53753afbb0761f193978/phone-remaining.png). [iPad Cancel](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/658e29f2ea88e0221274a19b55137446/pad-remove.png). |
| Offline and search | Open [Places](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/db0af0addf00b4b66798d57088149dc7/phone-places.png) while offline, choose the current place again, inspect [Images](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/7c7af06f5208b92333889bea8d475c64/phone-unavailable.png) and edit [the original offline recipe](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/1e5907c53dfe19c6d4854c0922043111/phone-offline-edit.png) after discarding a change. Add alpha from [No Matching Recipes](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0c60a2619bbc595d5455af275febc61a/phone-no-results.png) and confirm the filter clears. |
| Scroll and delayed writes | Swipe from [first](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/1248f8e9a55debd24dfc8b672f6e7d1f/phone-top.png) to [last row](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/cf723a7d106d8d7a10d8d1dc5ece4d02/phone-bottom.png), inspect and scroll to [provider limits](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/957a4b04c8f05fff770bf6abcce18352/phone-scroll-end.png). With `slow,saveFail`, edit tools:1, double-tap Save, go Home, come back and retry with another double tap. Reopen [the result](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/a2c9d19bac32af26ad0dc7103207166a/phone-edited.png). |

## Separate model checks

The initial Release launch with `--selftest` printed **48 passes**. The combined harness includes the final 49-check log. The [retest](#review-versions) adds one regression case. The provider declaration check inspects the fixture configuration only. These include canonical recipe conflicts, a distinct older failing list reply, queued inspection, draft identity, saving twice, edits during save, withdrawal and replay of removal prompts and unaffected scoped data. The independent `Race.swift` probe checked that filtering before an inspection starts sends only the second request, an old answer cannot delete A or consume B's question, and the saved recipe is visible. These checks exercise state transitions directly. They do not validate hit targets or user comprehension.

### Test limits

The first phone Filter run stalled in XCTest while waiting for animation idle after rotation. I terminated the study process and recorded that attempt as failed. The retry passed after starting the phone in landscape. Places also passed again. The independent rotation journey still changes orientation during an inspection. See [review versions](#review-versions) for source and capture dates. The mini rotation and final launch gallery cover the revised sidebar. The narrow phone and 11-inch inspection paths retain their previous layout.

[Mini search](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/65a016df53c0081f51f702f8064acd6e/pad-search.png) · [Long name alongside the selected row](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/06ea56a838412ca440ac9f4c45e1f6f2/pad-long.png) · [Removed from scope](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/c07fd3c6b9e5e6a0e8634b125c164235/pad-gone.png) · [Window menu](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/5473464069e33df38a4124fa97dbfa05/pad-menu.png) · [Reopened recipe](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/2f9937b91189d7d0eecc2bdf6a65b973/pad-saved.png) · [Cancel versus a fresh removal](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/0ee4b9c2563a6344b63dd0a33d27745c/pad-confirm.png) · [Other recipe remains](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/81fe787a52e8c52811b44398b75e46cb/pad-remaining.png)

The replay includes the XCUITest assertions, captured geometry and model log. VoiceOver speech, clipboard round-trip, precise one-point boundary transitions in resizable iPad windows, actual changes to Reduce Motion and Reduce Transparency and physical hardware remain untested.

## Review versions

All runs took place on 16 December 2026. Each SHA-256 identifies the single Swift file used for that run. The submitted project groups the same code in separate files for the entry point, checks, model and views. All executable lines match the last row. After regrouping, all 49 Release checks and five independent probes passed again.

| Source SHA-256 | Coverage |
| --- | --- |
| `39378e1f4de257ec348f671ecd0f05f4839d11361d4c4fdbf54289764913e9c6` | Initial phone suite |
| `a51f6beace43aa8b01c7f3452b82af88d57acca83c723620d5f91fb37d223004` | Revised docked counts at 900 pt and above, toolbar argument cleanup and consolidated imports. Mini suite, phone retry, light rotation and final launch gallery |
| `448f499dabcc643fa2625b4871a7410ae999eb1e989b0be6a373a3ea00a9067c` | Shorter comments only. Repeat of 48 Release checks and three probes |
| `76a659968719a09991d2c4243c5402198bf638a271c01f821a10892c86ebb612` | Name retained during refresh. 49 Release checks, three original probes, two timing probes and both disappearance tests on each device |

The earlier build lost the container name if a row disappeared while its inspection was pending or had already failed. With the corrected model, search for REGISTRY.NODE, tap Refresh and immediately tap the matching row using `--keys vanish,slow`. Both [phone](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/feb52521e3140407cde6da9ae457e2ab/phone-inflight.png) and [mini](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/e371edaf71517503e31a6247735e5a3c/pad-inflight.png) name the missing container. Each device also passed the original select-then-refresh case. The separate probe waited for the second list to start before selecting the row. The inspection took 5 or 300 ms against a 120 ms list delay. Both timings failed before the correction and passed afterwards.

To repeat the latest checks, use the [combined harness](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/8f21cc54dd63d4b78b71acf2214c9560/containers-replay.zip). Run `bash vanish.sh`, then `bash testbatch phone named.log InFlightVanish Vanish` and repeat with `pad` in place of `phone`. Check each log for two tests and zero failures.

## Rendered targets and contrast

The iPhone accessibility tree exposed the complete long name, image and state together. The first inventory row measured 370 × 95 pt. Filter, Refresh, Clear and New Recipe measured 44 × 44. The search fields measured 228 × 44 and 274 × 44 before typing. The Copy action measured 44 × 44, recovery Refresh 140 × 54 and both Remove and Cancel 288 × 48. For the final control layout I tapped 21 pt above and below the centre of both search fields and Places, then 21 pt below the centres of Edit, Cancel and the trailing installed menu. The toolbar drawings were about 36 pt high. Those edge taps worked. This samples touch expansion and does not certify every pixel, maximum-size key target or assistive technology.

The replay converts the screenshot profile to sRGB and compares a near-extreme ink pixel against the modal local fill. The filter sample uses the adjacent glass fill. Values are spot measurements of the iPhone 17 at standard text size. This study uses 4.5 to 1 for regular text and 3 to 1 for essential icons as proposed review thresholds. Each result below is a ratio to 1.

| Sample | Light | Dark |
| --- | ---: | ---: |
| Name and ID on rows | 21.00 | 17.01 |
| Image reference | 4.00 | 5.20 |
| Running | 6.34 | 10.97 |
| Stopped | 3.44 | 5.94 |
| Search prompt | 3.35 | 4.49 |
| Filter glyph | 5.25 | 3.89 |
| Refresh glyph | 20.66 | 12.67 |
| White recovery text on shared blue | 5.57 | 2.83 |

**Open colour decision.** The light secondary labels, both prompts and dark recovery text miss the threshold. Consider #51515A on the light panel and row (7.34 and 7.85), #C1C1C9 on the dark panel (6.08) and #081729 on #409CFF (6.37). These are calculations against sampled fills. Keep the approved tokens unchanged pending review and remeasure over moving content. Include muted metadata and destructive text in that review.

After scrolling to the dark list's last row, the prompt fill changed from RGB 60,61,62 to 40,40,40 and contrast rose from 4.49 to 5.47. The filter and refresh glyphs reached 5.21 and 14.74. This variation matters when the field sits over a moving list.

## Replay

In a scratch directory, put this study checkout in `review` and unpack the [review harness](https://gitlab.beluga-sirius.ts.net/-/project/91/uploads/8f21cc54dd63d4b78b71acf2214c9560/containers-replay.zip) beside it. Follow its README for the simulator IDs and initial display settings. The study runs entirely in memory. Each launch resets the data. The harness creates an XcodeGen project outside the product tree. It targets iOS 27, Swift 5 mode and the generated launch screen. The UI test target and the gallery use the same Swift source. For example, after running `bash run.sh`, open the long-name scenario with a booted iPhone 17.

```sh
xcrun simctl launch --terminate-running-process 'iPhone 17' com.flyingdice.containers.study3 --keys vanish
```

Add `slow` for delayed list, inspection and save, `outage` to lose the provider on the next read, `down` for a recoverable outage and `downstay` for persistent unavailability. Use `recipes,saveFail` to refuse the next save. The fixture never attempts a host change or contacts a node. A live implementation must retain scoped IDs, write headers, the provider boundary, server-side image-name validation and error handling. See the [shipping criteria](../stories/025-use-containers-on-neocloud.md).

## Outstanding judgement

- Can people find the state filter and distinguish a row from a command? Is the loss-of-scope explanation enough to recover without choosing a different identity? Decide after the [sessions](006-liquid-glass-brief.md). **No participant results.** Recruit at least five representative users. Record their first attempts, failures, recoveries and observed misunderstandings separately.
- Review the proposed words, content density, inspector field set and any contrast adjustments before a port. Verify VoiceOver reading order, hardware shortcuts and focus, Reduce Motion, Reduce Transparency, physical keyboard movement and real freely resized iPad windows. The native window control is a fixture. Local launcher checks cannot replace a deployed host test.
