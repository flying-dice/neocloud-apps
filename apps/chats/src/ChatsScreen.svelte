<script lang="ts">
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import PinnedGrid from '@neocloud/kit/patterns/PinnedGrid.svelte';
  import { groupMonogram, monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import { filterById, joinNames, listTime, members, preview } from './model.ts';
  import { app, assistantById, chatsIn, deleteChats, load, nameOf, openChat, openSheet, update } from './store.svelte.ts';
  import type { Chat } from './types.ts';

  // Mail's list for chats: the title, search, pinned chats as Messages' grid, then each chat with its picture, bold
  // title, time and chevron over a two-line preview. Swipe to pin, archive or delete; ⋯ to select several or edit pins.
  let query = $state('');
  const filter = $derived(filterById(app.filter ?? 'all'));
  const picture = (chat: Chat, size: number): string => members(chat).length > 1 ? groupMonogram(members(chat).map(nameOf), size)
    : assistantById(chat.agent)?.picture || monogram(nameOf(chat.agent), size);
  const matches = (chat: Chat) => !query.trim() || [chat.title, preview(chat, nameOf), ...members(chat).map(nameOf)]
    .some(text => text.toLowerCase().includes(query.trim().toLowerCase()));

  const all = $derived(chatsIn(filter.id).filter(matches));
  // Pinned chats sit in the grid, except while searching, selecting or editing pins, when they rejoin the list.
  const gridded = $derived(filter.id === 'all' && !query.trim() && !app.picking && !app.editingPins);
  const pinned = $derived(gridded ? all.filter(chat => chat.pinned) : []);
  const listed = $derived(gridded ? all.filter(chat => !chat.pinned) : all);

  const deleted = $derived(filter.id === 'deleted');
  const restoring = $derived(filter.id === 'archived' || deleted);
  // The prototype's swipes: Pin or Unpin from the leading edge (orange); Delete (a full swipe) and Archive (indigo)
  // from the trailing edge. Archived and deleted chats swipe to Restore (and, deleted, Delete Now).
  const swipe = (chat: Chat) => restoring
    ? { trailing: [
        ...(deleted ? [{ title: 'Delete Now', symbol: 'trash', destructive: true, onselect: () => (app.alert = { kind: 'delete-forever', chats: [chat.id] }) }] : []),
        { title: 'Restore', symbol: 'arrow.uturn.backward', color: 'systemBlue', onselect: () => update([chat.id], { archived: false, deleted: false }) },
      ] }
    : {
      leading: [{ title: chat.pinned ? 'Unpin' : 'Pin', symbol: chat.pinned ? 'pin.slash.fill' : 'pin.fill', color: 'systemOrange', onselect: () => update([chat.id], { pinned: !chat.pinned }) }],
      trailing: [
        { title: 'Delete', symbol: 'trash', destructive: true, onselect: () => deleteChats([chat.id]) },
        { title: 'Archive', symbol: 'archivebox', color: 'systemIndigo', onselect: () => update([chat.id], { archived: true, pinned: false }) },
      ],
    };

  const togglePick = (id: number) => { const picking = app.picking ?? []; app.picking = picking.includes(id) ? picking.filter(p => p !== id) : [...picking, id]; };
  const name = (chat: Chat) => joinNames(members(chat).map(nameOf));
  const sections = $derived([{ id: 'chats', rows: listed.map(chat => ({
    id: 'chat-' + chat.id, message: true, lines: 2, title: chat.title, time: listTime(chat.updated), subtitle: preview(chat, nameOf),
    avatar: picture(chat, 40), unread: chat.unread,
    // The chevron only on a phone, and not while selecting or editing pins (the prototype's ChatRow).
    accessory: app.compact && !app.picking && !app.editingPins ? 'chevron' : undefined,
    // Selecting: the edit-mode circles. Editing pins: an orange pin to pin, a grey struck pin to unpin.
    check: app.picking ? app.picking.includes(chat.id) : undefined,
    lead: app.editingPins ? { label: chat.pinned ? `Unpin ${chat.title}` : `Pin ${chat.title}`,
      color: chat.pinned ? 'var(--nc-color-system-gray, #8e8e93)' : 'var(--nc-color-system-orange, #ff9500)', symbol: chat.pinned ? 'pin.slash.fill' : 'pin.fill',
      onselect: () => update([chat.id], { pinned: !chat.pinned }) } : undefined,
    selected: !app.picking && !app.editingPins && !app.compact && app.selected === chat.id,
    label: `${chat.title}, ${name(chat)}, ${listTime(chat.updated)}${chat.unread ? ', unread' : ''}`,
    testid: 'chat-' + chat.id, swipe: app.picking || app.editingPins ? undefined : swipe(chat),
    onselect: () => (app.picking ? togglePick(chat.id) : app.editingPins ? null : openChat(chat.id)),
  })) }]);

  // Selecting or editing pins: Done alone in the bar (the back button stays). Selecting puts Read, Archive and Delete in
  // the bottom toolbar, spread across it, until something is ticked greyed; acting keeps you selecting.
  const picked = $derived(app.picking ?? []);
  const done = () => { app.picking = null; app.editingPins = false; };
  const items = $derived(app.picking || app.editingPins ? {
    trailing: [{ systemItem: 'done', prominent: true, testid: 'mode-done', onselect: done }],
  } : {
    // Trailing items run from the edge inwards (UIKit's order): compose at the edge, ⋯ beside it, as Mail.
    trailing: [
      // On iPad compose sits top right of the conversation's panel instead (STYLE-GUIDE rule 20).
      ...(app.compact ? [{ systemItem: 'compose', label: 'New Chat', testid: 'compose', onselect: () => openSheet({ kind: 'compose' }) }] : []),
      { image: 'ellipsis.circle', label: 'More', testid: 'more', menu: { items: [
        { title: 'Select Chats', symbol: 'checkmark.circle', onselect: () => (app.picking = []) },
        { title: 'Edit Pins', symbol: 'pin', onselect: () => (app.editingPins = true) },
      ] } },
    ],
  });
  const space = { systemItem: 'flexibleSpace' };
  const toolbarItems = $derived(!app.picking ? [] : deleted ? [
    { title: 'Restore', disabled: !picked.length, onselect: () => { update(picked, { deleted: false, archived: false }); app.picking = []; } },
    space,
    { title: 'Delete', destructive: true, disabled: !picked.length, onselect: () => { app.alert = { kind: 'delete-forever', chats: picked }; app.picking = []; } },
  ] : [
    { title: 'Read', disabled: !picked.length, testid: 'pick-read', onselect: () => { update(picked, { unread: false }); app.picking = []; } },
    space,
    { title: restoring ? 'Restore' : 'Archive', disabled: !picked.length, testid: 'pick-archive',
      onselect: () => { update(picked, restoring ? { archived: false } : { archived: true, pinned: false }); app.picking = []; } },
    space,
    { title: 'Delete', destructive: true, disabled: !picked.length, testid: 'pick-delete', onselect: () => { deleteChats(picked); app.picking = []; } },
  ]);
</script>

<Screen title={filter.id === 'all' ? 'Chats' : filter.title} ground="plain" search="Search" onsearch={(text: string) => (query = text)}
  data-screen="chats" data-testid="chats-list" {items} {toolbarItems}>
  {#if app.failed}
    <EmptyState centered symbol="exclamationmark.triangle" title="Chats Didn’t Load" message="The node didn’t answer. Check your connection, then try again." action="Try Again" actionStyle="gray" onaction={load} />
  {:else if !app.loaded}
    <EmptyState centered loading title="Loading Chats" />
  {:else}
    {#if pinned.length}
      <PinnedGrid data-testid="pinned" items={pinned.map(chat => ({ id: chat.id, title: chat.title, image: picture(chat, 76), unread: chat.unread,
        label: chat.title, testid: 'pinned-' + chat.id, onselect: () => openChat(chat.id),
        menu: { items: [
          { title: 'Unpin', symbol: 'bookmark.fill', onselect: () => update([chat.id], { pinned: false }) },
          { title: chat.unread ? 'Mark as Read' : 'Mark as Unread', symbol: 'envelope.fill', onselect: () => update([chat.id], { unread: !chat.unread }) },
          { title: 'Delete', symbol: 'trash', destructive: true, onselect: () => deleteChats([chat.id]) },
        ] } }))} />
    {/if}
    {#if listed.length}
      <GroupedList appearance="plain" {sections} />
    {:else if !pinned.length}
      {#if query.trim()}
        <EmptyState centered symbol="magnifyingglass" title={`No Results for “${query.trim()}”`} message="Check the spelling or try a new search." />
      {:else}
        <EmptyState centered symbol={filter.symbol} title={filter.id === 'all' ? 'No Chats' : `No ${filter.title}`}
          message={filter.id === 'all' ? 'Chats you start appear here.' : filter.id === 'deleted' ? 'Deleted chats wait here until you delete them for good.' : 'Chats appear here when they match.'} />
      {/if}
    {/if}
  {/if}
</Screen>
