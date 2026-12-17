# Keychain approved OS 27 baseline

Approved in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580) against the [immutable migration review](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md).

[Phone](approved/iphone.png) · [iPad](approved/ipad.png) · [Review card](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/14-keychain.png)

Source requirements were transferred from the [NeoC Keychain vault](https://github.com/flying-dice/neoc/tree/ff2d6793/apps/keychain/requirements). The archived VOS design remains for requirements traceability. The approved OS 27 pictures govern the port.

## Framework7 port

The window is a Svelte app on Framework7 with its iOS theme. [Keychain on Svelte and Framework7](003-framework7-port.md) records its stack, the Framework7 control for each part of the card, the material differences and the keyboard behaviour. It keeps the layout, states and journeys below.

## Fleet UIKit port (superseded)

The Fleet window followed the approved three-pane iPad layout and compact All Items screen, with a Library toolbar button at compact and intermediate widths. The credential access status occupies the iPad detail pane and appears below the All Items heading on iPhone. The purple key glyph, pane backgrounds and toolbar position carry over to the unavailable state. Item counts, sample rows, search, add, reveal and delete require an authorized host credential adapter.

The New Item sheet the card does not draw follows [the prototype](../prototype/Keychain.swift): Cancel, New Item and Add in its bar, Service, Account and Password on one island with their labels in a 96 pt column, and the refusal or the adopt note under it. While the list is on its way the panes keep their places with the Fleet loading skeletons (the count, the rows and the accounts).

Fleet verification follows the [NeoCloud availability story](../stories/014-check-keychain-availability.md).

These WebKit captures of the Fleet window, kept as history, show the credential availability reported by the installed app on a disposable NeoCloud node at revision `daa6c041ddb5b803`.

| Appearance | iPad | iPhone |
| --- | --- | --- |
| Light | [Three-pane view](images/keychain-fleet-ipad-light.png) | [All Items](images/keychain-fleet-iphone-light.png) |
| Dark | [Three-pane view](images/keychain-fleet-ipad-dark.png) | [All Items](images/keychain-fleet-iphone-dark.png) |

## Pre-Fleet Framework7 port verification (history)

This predates the Fleet UI Kit port. Evidence for the current Framework7 window is on its merge request ([!7](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-keychain/-/merge_requests/7)).

The package was deployed from its release-format archive to an isolated NeoCloud node. Chromium exercised the Framework7 9.4.0 window at 402 × 874 (3×) and 1032 × 1376 (2×), matching the original PNG dimensions.

[Compact web PNG](verification/iphone-web.png) · [iPad web PNG](verification/ipad-web.png)

- Verified the browser displays the unavailable credential state and disables the Add Item control.
- Verified the capability API returns no credential metadata, and the absent read and write routes return 404.
- The approved pictures show available credential access. The web renders prove the actual unavailable state, so an equivalent pixel comparison is blocked on the host credential adapter and owner authorization.
