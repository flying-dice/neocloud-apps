import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { UIContextMenuInteraction, UIContextMenuConfiguration, menu, action } from '@neocloud/uikit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-context-menu>`: what a long press (or a right-click) on an item shows, as UIContextMenuInteraction presents it:
 * the screen blurs and dims, the item lifts out of it (or a larger preview of it appears), and the item's commands hang
 * below it. A tap outside closes it; a tap on a preview opens the item.
 *
 * Use a context menu for the commands that act on one item in a list or grid (pin, share, move, delete a note), so the
 * row itself stays a single tap to open. Put the same commands somewhere visible too (swipe actions, the item's own
 * screen): a context menu is a shortcut, not the only way.
 *
 * An app doesn't write this element. Attach a `UIContextMenuInteraction` to the row (or any kit view) with
 * `addInteraction`; its delegate returns a `UIContextMenuConfiguration` for the place pressed, and the interaction
 * presents this element. In a list with a diffable data source, the collection view's delegate
 * (`contextMenuConfigurationForItemsAt`) does the same for every row.
 *
 * ```js
 * row.addInteraction(new UIContextMenuInteraction({
 *   configurationForMenuAtLocation: () => new UIContextMenuConfiguration({
 *     actionProvider: () => menu({ children: [
 *       action({ title: 'Share Note', image: 'square.and.arrow.up', handler: share }),
 *       action({ title: 'Delete', image: 'trash', attributes: ['destructive'], handler: remove }),
 *     ] }),
 *   }),
 * }));
 * ```
 *
 * | UIContextMenuConfiguration | |
 * | --- | --- |
 * | `actionProvider` | returns the UIMenu shown (groups, submenus and destructive actions as in a pull-down) |
 * | `previewProvider` | returns an element shown above the menu, larger than the row (its `preferredContentSize` sizes it); without one the row itself lifts |
 * | `identifier` | which item the menu is for |
 *
 * | `<ui-context-menu>` | |
 * | --- | --- |
 * | `configuration` (property) | the UIContextMenuConfiguration |
 * | `source` (property) | the pressed element |
 * | `onCommit` (property) | called when the preview is tapped (the interaction's `willPerformPreviewActionForMenuWith`) |
 *
 * Events: `didDismiss` when it closes; the chosen action's `handler` runs, and its menu fires `menuActionTriggered`.
 * The interaction's delegate also hears `willDisplayMenuFor` and `willEndFor`.
 */
export default {
  title: 'UI Kit/Organisms/Context Menu',
  tags: ['autodocs'],
};

/** A note's commands: a group, then Delete in red on its own. */
const noteMenu = () => menu({ children: [
  menu({ options: ['displayInline'], children: [
    action({ title: 'Share Note', image: 'square.and.arrow.up' }),
    action({ title: 'Duplicate', image: 'doc.on.doc' }),
    action({ title: 'Move', image: 'folder' }),
  ] }),
  action({ title: 'Delete', image: 'trash', attributes: ['destructive'] }),
] });

/** A note's preview: its title and the start of its text, larger than the row. */
const notePreview = () => {
  const preview = document.createElement('nc-content');
  preview.innerHTML = `<h2>Migration plan</h2><p class="nc-meta">Today at 09:41</p>
    <p>Move the DNS zone to vos-eu before the mail records, so nothing bounces while the MX records change.</p>
    <ul><li>Lower the TTLs to 300 the day before</li><li>Copy the zone and check it answers</li><li>Switch the name servers</li></ul>`;
  preview.preferredContentSize = { width: 370, height: 250 };
  return preview;
};

const attached = new WeakSet();
/** Gives a row its context menu, once its element exists. */
const contextMenu = (preview) => ref((row) => {
  if (!row || attached.has(row)) return;
  attached.add(row);
  const interaction = new UIContextMenuInteraction({
    configurationForMenuAtLocation: () => new UIContextMenuConfiguration({
      actionProvider: noteMenu,
      previewProvider: preview ? notePreview : null,
    }),
  });
  row.addInteraction(interaction);
  row.contextMenuInteraction = interaction;
});

const notes = (preview, context) => screen(html`<nc-stack>
  <nc-screen title="Server Notes">
    <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
    <nc-list>
      <nc-section header="Today">
        <nc-row text="Migration plan" subtitle="09:41  Move the DNS zone before the mail records" accessory="chevron" ${contextMenu(preview)} ${pressOnceShown}></nc-row>
        <nc-row text="Backup schedule" subtitle="08:12  Nightly at 02:00, kept for 30 days" accessory="chevron" ${contextMenu(preview)}></nc-row>
        <nc-row text="Certificates to renew" subtitle="07:55  api, mail and the status page" accessory="chevron" ${contextMenu(preview)}></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>`, { appearance: appearanceOf(context) });

const pressed = new WeakSet();
/** Presses the row once it's on the page, as a long press does, so the story shows its menu. (An app doesn't do this.) */
const pressOnceShown = ref((row) => {
  if (!row || pressed.has(row)) return;
  pressed.add(row);
  setTimeout(() => press(row), 200);
});
/** What the row's interaction does on a long press: asks for the configuration and presents `<ui-context-menu>`. */
const press = async (row) => {
  const app = row.closest('nc-app, ui-window');
  const box = row.getBoundingClientRect();
  const configuration = app && row.contextMenuInteraction?.configuration({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  if (!configuration) return;
  const view = document.createElement('ui-context-menu');
  view.configuration = configuration;
  view.source = row;
  // In the window, as the interaction puts it.
  app.append(view);
  requestAnimationFrame(() => view.present());
};

/** Without a preview: the pressed row lifts out of the blurred screen, its menu below it. */
export const OnARow = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => notes(false, context),
};

/** With a preview: a larger view of the note above the menu; tapping it opens the note. */
export const WithPreview = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => notes(true, context),
};
