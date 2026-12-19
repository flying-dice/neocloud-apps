// The Mail blueprint the Mail, swipe-action, edit-mode, sheet and iPad patterns share: its sample data, and the two
// things a mailbox does in code rather than markup (its rows' swipe actions, and their context menus). The patterns'
// descriptions show the same code an app writes.
import { ref } from 'lit/directives/ref.js';
import {
  NCCollectionView, NCCollectionViewDiffableDataSource, NSDiffableDataSourceSnapshot, NCCollectionLayoutListConfiguration,
  NCCollectionViewCompositionalLayout, NCContextualAction, NCSwipeActionsConfiguration, NCContextMenuInteraction,
  NCContextMenuConfiguration, menu, action,
} from '@neocloud/kit';

/** The account's mailboxes, as Mail's Mailboxes screen lists them. */
export const mailboxes = [
  { id: 'inbox', title: 'Inbox', symbol: 'tray', count: 2 },
  { id: 'vip', title: 'VIP', symbol: 'star', count: 0 },
  { id: 'drafts', title: 'Drafts', symbol: 'doc', count: 1 },
  { id: 'sent', title: 'Sent', symbol: 'tray.and.arrow.up', count: 0 },
  { id: 'junk', title: 'Junk', symbol: 'xmark.circle', count: 0 },
  { id: 'trash', title: 'Trash', symbol: 'trash', count: 0 },
  { id: 'archive', title: 'Archive', symbol: 'archivebox', count: 0 },
];

/** The Inbox's messages, newest first. */
export const messages = [
  { id: 'm1', from: 'Shockwave', subject: 'Cluster upgrade tonight', preview: 'The control plane moves to the new release at 22:00. Expect a minute or two without the API while it restarts.', time: '09:41', unread: true },
  { id: 'm2', from: 'Soundwave', subject: 'Logs from the overnight run', preview: 'Attached the logs from the overnight batch. Two retries on the DNS sync, otherwise clean.', time: '08:12', unread: true },
  { id: 'm3', from: 'Starscream', subject: 'Shell in React and Vue', preview: 'Tried the shell in React and Vue this afternoon. Both build the Notes demo with the same elements.', time: 'Yesterday' },
  { id: 'm4', from: 'Ravage', subject: 'Certificates to renew', preview: 'api, mail and the status page expire on the 2nd. I can renew them on Monday unless you want them sooner.', time: 'Tuesday' },
  { id: 'm5', from: 'Laserbeak', subject: 'Backup report', preview: 'Nightly backups ran at 02:00 on every node. The DNS zone is 4 MB, the notes database 210 MB.', time: '15/12/2026' },
];

/** Swipe actions for every row: Unread from the leading edge; More, Flag and Trash from the trailing edge. */
export function swipeLayout({ onTrash = () => {}, onUnread = () => {} } = {}) {
  const config = new NCCollectionLayoutListConfiguration('plain');
  config.leadingSwipeActionsConfigurationProvider = (indexPath) => {
    const unread = new NCContextualAction('normal', 'Unread', (action, row, done) => { onUnread(indexPath); done(true); });
    unread.backgroundColor = 'systemBlue';
    return new NCSwipeActionsConfiguration([unread]);
  };
  config.trailingSwipeActionsConfigurationProvider = (indexPath) => {
    const trash = new NCContextualAction('destructive', 'Trash', (action, row, done) => { onTrash(indexPath); done(true); });
    const flag = new NCContextualAction('normal', 'Flag', (action, row, done) => done(true));
    flag.backgroundColor = 'systemOrange';
    const more = new NCContextualAction('normal', 'More', (action, row, done) => done(true));
    return new NCSwipeActionsConfiguration([trash, flag, more]); // the first is outermost, and a full swipe performs it
  };
  return NCCollectionViewCompositionalLayout.list(config);
}

/** A message's commands, for its long press. */
export const messageMenu = () => menu({ children: [
  menu({ options: ['displayInline'], children: [
    action({ title: 'Reply', image: 'arrowshape.turn.up.left' }),
    action({ title: 'Mark as Unread', image: 'envelope.fill' }),
  ] }),
  menu({ options: ['displayInline'], children: [
    action({ title: 'Move Message', image: 'folder' }),
    action({ title: 'Archive Message', image: 'archivebox' }),
  ] }),
  action({ title: 'Trash Message', image: 'trash', attributes: ['destructive'] }),
] });

/**
 * Fills an `<nc-collection-view>` with `list` as `nc-message-row`s from a diffable data source, gives it the swipe
 * actions, and gives each row its context menu. Use as `${ref(inbox(list))}` on the collection view.
 */
export const inbox = (list = messages, options = {}) => (collectionView) => {
  if (!collectionView || collectionView.dataSource) return;
  collectionView.collectionViewLayout = swipeLayout(options);
  const rows = new NCCollectionView.CellRegistration((row, indexPath, id) => {
    const message = list.find((m) => m.id === id);
    Object.assign(row, { name: message.from, subject: message.subject, subtitle: message.preview, time: message.time, unread: !!message.unread, lines: 2, chevron: true });
    row.dataset.id = id;
    if (!row.contextMenuInteraction) {
      row.contextMenuInteraction = new NCContextMenuInteraction({ configurationForMenuAtLocation: () => new NCContextMenuConfiguration({ actionProvider: messageMenu }) });
      row.addInteraction(row.contextMenuInteraction);
    }
  }, 'nc-message-row');
  const dataSource = new NCCollectionViewDiffableDataSource(collectionView, (view, indexPath, id) => view.dequeueConfiguredReusableCell(rows, indexPath, id));
  const snapshot = new NSDiffableDataSourceSnapshot();
  snapshot.appendSections(['inbox']);
  snapshot.appendItems(list.map((m) => m.id));
  dataSource.apply(snapshot, false);
};

/** `ref(inbox())`, for a template. */
export const inboxRef = (list, options) => ref(inbox(list, options));

/** Waits for a story's screens to settle (the stack's slide, the rows' first layout). */
export const settled = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * For the stories only (an app doesn't do this): drags a row sideways as a finger would, `dx` points (negative reveals
 * the trailing actions), so a story can show its swipe actions open.
 */
export function swipeRow(row, dx) {
  if (!row) return;
  const box = row.getBoundingClientRect();
  const y = box.top + box.height / 2;
  const x = dx < 0 ? box.right - 20 : box.left + 60;
  const event = (type, clientX) => new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, pointerType: 'touch', clientX, clientY: y });
  row.dispatchEvent(event('pointerdown', x));
  for (let step = 1; step <= 10; step++) window.dispatchEvent(event('pointermove', x + (dx * step) / 10));
  row.dispatchEvent(event('pointerup', x + dx)); // on the row, so its long press stops waiting too
}

/** For the stories only: presses and holds a row with a context menu, as a long press does. */
export function pressRow(row) {
  const box = row?.getBoundingClientRect();
  if (box) row.contextMenuInteraction?.presentMenu({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
}
