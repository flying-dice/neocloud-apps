# Approved NeoCloud visual baseline

The product owner approved the iPhone and iPad review on 3 December 2026. Start the port from the [product requirements](../index.md) and compare the result with the [iPhone baseline](iphone.png) and [iPad baseline](ipad.png). The original [versioned approval packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md) records the approval across all applications.

## Original implementation comparison

- [iPhone web capture](actual/iphone.png) and [pixel difference](actual/iphone-diff.png) at 402 × 874 CSS pixels, DPR 3.
- [iPad web capture](actual/ipad.png) and [pixel difference](actual/ipad-diff.png) at 1032 × 1376 CSS pixels, DPR 2.

Framework7 provides the panel, navigation bar, lists, searchbar, segmented controls, checkbox, dialogs, popup and toast. The desktop note pane sits beside the list in the approved three-column arrangement; the compact reader and list share one pane. Browser capture omits the iOS status bar, uses the scratch node's current fixture timestamps, and shows the Markdown links inline as well as their related-note entries.

- [Framework7 Panel](https://framework7.io/docs/panel)
- [Framework7 List](https://framework7.io/docs/list-view)
- [Framework7 Searchbar](https://framework7.io/docs/searchbar)

[Notebook Graph on iPad](actual/ipad-graph.png) records the browser verification of the network view. Four notes produce three unique links, and clicking a note dot opens its note. The approved review packet included the reading view.

## Framework7 Svelte

The Framework7 Svelte build replaces the Fleet build ([#3](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-notebooks/-/issues/3)). It is compared with the same iPhone and iPad baselines. The [Framework7 design note](../designs/003-framework7-svelte.md) lists the material differences from them. [Merge request !7](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-notebooks/-/merge_requests/7) names the reviewed revision, its [vos-dev preview](https://vos-dev.beluga-sirius.ts.net:8444/apps/notebooks/) and pipeline, the responsive captures in light and dark, and the Spotlight demo. A commit can't name its own revision, so the merge request records it.

The comparison fixture ends the Launch brief with `[[Navigation map]] #launch`. As on the card, Read shows that closing line as the Related note card and the tag chip, and does not repeat it in the text. See [decision 013](../decisions/013-a-closing-line-of-links-and-tags-is-not-repeated.md).

## Fleet UIKit (superseded)

**Not reviewed; superseded by the Framework7 build.** Revision `710eb5b983e08549` was deployed to vos-dev by [this pipeline](https://gitlab.beluga-sirius.ts.net/flying-dice/vos-dev-ansible/-/pipelines/22696). No review decision is needed for it. Its criteria are under [superseded Fleet criteria](../index.md#superseded-fleet-criteria).
