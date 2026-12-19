import { html } from 'lit';
import { inboxRef, swipeRow, pressRow, settled } from './mail-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * Actions on one row of a list without opening it: **swipe actions** (Mail's Trash, Flag and Unread; Reminders' Details
 * and Delete) and the **context menu** a long press opens (Contacts' Call, Share, Delete Contact). Both are shortcuts:
 * whatever they do can also be done from the item's own screen or the bar's ⋯ menu.
 *
 * **Swipe actions.** In SwiftUI you'd write
 *
 * ```swift
 * .swipeActions(edge: .trailing) {
 *   Button(role: .destructive) { trash(message) } label: { Label("Trash", systemImage: "trash") }
 *   Button { flag(message) } label: { Label("Flag", systemImage: "flag") }.tint(.orange)
 * }
 * .swipeActions(edge: .leading) { Button("Unread") { markUnread(message) }.tint(.blue) }
 * ```
 *
 * Here it is UIKit's way, as `UICollectionLayoutListConfiguration`'s swipe-action providers: the list is a
 * `<nc-collection-view>` filled from a diffable data source, and its layout's providers return the actions for a row.
 * The first trailing action is outermost, and a full swipe performs it, as in iOS. Rows are still `nc-message-row` or
 * `nc-row` (the registration names the element), so they look and fire `select` as anywhere else.
 *
 * ```js
 * import { NCCollectionView, NCCollectionViewDiffableDataSource, NSDiffableDataSourceSnapshot, NCCollectionLayoutListConfiguration,
 *   NCCollectionViewCompositionalLayout, NCContextualAction, NCSwipeActionsConfiguration } from '@neocloud/kit';
 *
 * export const inbox = (messages) => (collectionView) => {
 *   const config = new NCCollectionLayoutListConfiguration('plain');
 *   config.trailingSwipeActionsConfigurationProvider = (indexPath) => {
 *     const trash = new NCContextualAction('destructive', 'Trash', (action, row, done) => { trashMessage(row.dataset.id); done(true); });
 *     const flag = new NCContextualAction('normal', 'Flag', (action, row, done) => { flagMessage(row.dataset.id); done(true); });
 *     flag.backgroundColor = 'systemOrange';
 *     return new NCSwipeActionsConfiguration([trash, flag]);
 *   };
 *   collectionView.collectionViewLayout = NCCollectionViewCompositionalLayout.list(config);
 *
 *   const rows = new NCCollectionView.CellRegistration((row, indexPath, id) => {
 *     const m = messages.find((m) => m.id === id);
 *     Object.assign(row, { name: m.from, subject: m.subject, subtitle: m.preview, time: m.time, unread: m.unread, lines: 2 });
 *     row.dataset.id = id;
 *   }, 'nc-message-row');
 *   const dataSource = new NCCollectionViewDiffableDataSource(collectionView, (view, indexPath, id) => view.dequeueConfiguredReusableCell(rows, indexPath, id));
 *   const snapshot = new NSDiffableDataSourceSnapshot();
 *   snapshot.appendSections(['inbox']);
 *   snapshot.appendItems(messages.map((m) => m.id));
 *   dataSource.apply(snapshot);
 * };
 * ```
 *
 * ```svelte
 * <nc-collection-view list-appearance="plain" scrolls="false" {@attach inbox(messages)}
 *   onselect={(e) => open(e.target.dataset.id)}></nc-collection-view>
 * ```
 *
 * When the messages change, apply a new snapshot (new and removed ids animate in and out). A row whose content changed
 * keeps its element: set its properties (`row.unread = false`). Give an action a `backgroundColor` (systemBlue for
 * Unread, systemOrange for Flag, systemGray, the default, for More) and keep its title a word or two. An action with an
 * `image` shows only the symbol.
 *
 * In the shell, write the actions as markup instead: `<nc-action swipe="trailing" title="Delete" symbol="trash" destructive>`
 * children of an `nc-row` or `nc-message-row` in an `<nc-list>`, each firing `select` (Shell/List, Swipe actions).
 *
 * **Context menus.** In SwiftUI, `.contextMenu { … }` (and `.contextMenu(menuItems:preview:)`). Here an
 * `NCContextMenuInteraction` on the row: a long press (or a right-click) blurs the screen, lifts the row and shows its
 * menu. Group the commands with inline submenus and put the destructive one last; it works on any `nc-row` or
 * `nc-message-row`, in `<nc-list>` too.
 *
 * ```js
 * import { NCContextMenuInteraction, NCContextMenuConfiguration, menu, action } from '@neocloud/kit';
 *
 * const withMenu = (row) => row.addInteraction(new NCContextMenuInteraction({
 *   configurationForMenuAtLocation: () => new NCContextMenuConfiguration({ actionProvider: () => menu({ children: [
 *     action({ title: 'Reply', image: 'arrowshape.turn.up.left', handler: () => reply(row.dataset.id) }),
 *     action({ title: 'Trash Message', image: 'trash', attributes: ['destructive'], handler: () => trash(row.dataset.id) }),
 *   ] }) }),
 * }));
 * ```
 *
 * ```svelte
 * <nc-row text={contact.name} {@attach withMenu} onselect={() => open(contact.id)}></nc-row>
 * ```
 */
export default {
  title: 'Patterns/Swipe actions and context menus',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const mailbox = (context) => screen(html`<nc-stack>
  <nc-screen title="Mailboxes" data-screen="mailboxes"></nc-screen>
  <nc-screen title="Inbox" ground="plain" data-screen="mailbox">
    <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
    <nc-search placeholder="Search"></nc-search>
    <nc-collection-view list-appearance="plain" scrolls="false" ${inboxRef()}></nc-collection-view>
  </nc-screen>
</nc-stack>`, { appearance: appearanceOf(context) });

const firstRow = (canvasElement) => [...canvasElement.querySelectorAll('nc-screen[data-visible] nc-message-row')].at(0)
  ?? canvasElement.querySelector('nc-message-row');

/** Swiped from the trailing edge: Trash outermost (a full swipe performs it), then Flag and More. */
export const TrailingActions = {
  render: (args, context) => mailbox(context),
  play: async ({ canvasElement }) => { await settled(); swipeRow(firstRow(canvasElement), -240); },
};

/** Swiped from the leading edge: Unread, in blue. */
export const LeadingAction = {
  render: (args, context) => mailbox(context),
  play: async ({ canvasElement }) => { await settled(); swipeRow(firstRow(canvasElement), 90); },
};

/** Pressed and held: the row lifts out of the blurred screen with its commands, Trash Message last in red. */
export const ContextMenu = {
  render: (args, context) => mailbox(context),
  play: async ({ canvasElement }) => { await settled(); pressRow(firstRow(canvasElement)); },
};
