import { html, render } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-collection-view-controller>`: NCCollectionViewController, a view controller whose content is one
 * `<nc-collection-view>` (`collectionView`). It makes the collection view, fills itself with it, picks the ground for
 * the list's appearance (white for plain, grey otherwise) and deselects the selected items each time it comes back on
 * screen.
 *
 * **In an app, use `<nc-screen>` with an `<nc-list>`**: the same list, as markup your framework renders. Use this
 * controller when porting a Swift screen written against NCCollectionViewController (a compositional layout, a
 * diffable data source, cell registrations), or when you subclass it in code.
 *
 * It is created in code (`new NCCollectionViewController({ collectionViewLayout })`) or in markup; then fill
 * `collectionView`: its `dataSource` (a NCCollectionViewDiffableDataSource), or `<nc-list-section>`s with cells
 * rendered into it, as here.
 *
 * Attributes: as `<nc-view-controller>` (`title`, `view-background-color`, its bar slots). Properties:
 * `collectionView`, `collectionViewLayout`, `clearsSelectionOnViewWillAppear` (true by default). The collection
 * view's own events bubble from it (`didSelectItem` from its cells).
 */
export default {
  title: 'NC Kit/Templates/CollectionViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

/** Renders the folders list into the controller's collection view. */
const folders = (appearance) => (controller) => {
  if (!controller) return;
  controller.collectionView.listAppearance = appearance;
  render(html`
    <nc-list-section header="iCloud">
      <nc-collection-view-list-cell text="Notes" image="folder" accessories="label:24 disclosureIndicator"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8 disclosureIndicator"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell text="Recently Deleted" image="trash" accessories="label:3 disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>
    <nc-list-section header="On My iPhone">
      <nc-collection-view-list-cell text="Recipes" image="folder" accessories="label:5 disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>`, controller.collectionView);
};

/** A list of places on the grey ground: the default inset grouped appearance. */
export const Default = {
  render: (args, context) => screen(html`
    <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <nc-collection-view-controller title="Folders" ${ref(folders('insetGrouped'))}>
        <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="New Folder"></nc-bar-button-item>
      </nc-collection-view-controller>
    </nc-navigation-controller>`, { appearance: appearanceOf(context) }),
};
