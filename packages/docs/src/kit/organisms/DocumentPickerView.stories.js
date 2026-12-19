import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-document-picker-view>`: the document browser's content (UIDocumentPickerViewController): a title with Cancel and
 * ⋯, a search field, the tab's empty state, and the Recents, Shared and Browse tabs. It is drawn by the kit, so opening
 * a file starts the same way in every browser; Browse opens the browser's own file chooser, which picks the files.
 *
 * Offer it where the person brings a file in (attach a file to a note, import a list of DNS records). **An app doesn't
 * write this element:** it presents a `UIDocumentPickerViewController`, which puts this view in a full-height
 * `<ui-sheet>`, switches tabs, and tells its delegate which files were picked, or that the person cancelled.
 *
 * ```js
 * const picker = new UIDocumentPickerViewController({ forOpeningContentTypes: [UTType.plainText] });
 * picker.delegate = {
 *   documentPickerDidPickDocumentsAt: (picker, files) => attach(files),
 *   documentPickerWasCancelled: () => {},
 * };
 * picker.present();
 * ```
 *
 * | Attribute | |
 * | --- | --- |
 * | `heading` | the title, and the empty state's "No …": the open tab's name (Recents by default) |
 * | `selected-tab` | the open tab: 0 Recents, 1 Shared, 2 Browse |
 * | `tabs` (property) | the tab bar's tabs: `{ title, image }` (an SF Symbol) |
 *
 * Events (not bubbling): `cancel` when Cancel is tapped, `tab` ({ detail: the tab's index }) when a tab is chosen.
 */
export default {
  title: 'UI Kit/Organisms/Document Picker View',
  tags: ['autodocs'],
};

/** The note a file is being attached to, under the sheet. */
const note = html`<nc-stack>
  <nc-screen title="Server Notes"></nc-screen>
  <nc-screen title="" ground="plain">
    <nc-bar-item image="paperclip" aria-label="Attach File"></nc-bar-item>
    <nc-content>
      <p class="nc-meta center">Today at 09:41</p>
      <h2>Migration plan</h2>
      <p>Attach the exported zone file before switching the name servers.</p>
    </nc-content>
  </nc-screen>
</nc-stack>`;

/** Opening a file: Recents, with nothing opened yet. */
export const Recents = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${note}
    <ui-sheet presented detents="large">
      <ui-document-picker-view></ui-document-picker-view>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
};

/** The Shared tab chosen: the title and the empty state follow it. */
export const Shared = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${note}
    <ui-sheet presented detents="large">
      <ui-document-picker-view heading="Shared" selected-tab="1"></ui-document-picker-view>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
};
