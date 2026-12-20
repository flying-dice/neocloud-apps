<script lang="ts">
  import { groupMonogram, monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import PinnedGrid from './PinnedGrid.svelte';
  import ChatRow from './ChatRow.svelte';
  import { filterById, joinNames, listTime, members, preview } from './model.ts';
  import { app, assistantById, chatsIn, deleteChats, load, nameOf, openChat, openSheet, update } from './store.svelte.ts';
  import type { Chat } from './types.ts';

  // Mail's list for chats: the title, search, pinned chats as Messages' grid, then each chat with its picture, bold
  // title, time and chevron over a two-line preview. Swipe to pin, archive or delete; ⋯ to select several or edit pins.
  let query = $state('');
  const needle = $derived(query.trim().toLowerCase());
  const filter = $derived(filterById(app.filter ?? 'all'));
  const picture = (chat: Chat, size: number): string => members(chat).length > 1 ? groupMonogram(members(chat).map(nameOf), size)
    : assistantById(chat.agent)?.picture || monogram(nameOf(chat.agent), size);
  const matches = (chat: Chat) => !needle || [chat.title, preview(chat, nameOf), ...members(chat).map(nameOf)]
    .some(text => text.toLowerCase().includes(needle));

  const all = $derived(chatsIn(filter.id).filter(matches));
  // Pinned chats sit in the grid, except while searching, selecting or editing pins, when they rejoin the list.
  const gridded = $derived(filter.id === 'all' && !needle && !app.picking && !app.editingPins);
  const pinned = $derived(gridded ? all.filter(chat => chat.pinned) : []);
  const listed = $derived(gridded ? all.filter(chat => !chat.pinned) : all);
  const deleted = $derived(filter.id === 'deleted');
  const restoring = $derived(filter.id === 'archived' || deleted);

  const picked = $derived(app.picking ?? []);
  const togglePick = (id: number) => { app.picking = picked.includes(id) ? picked.filter(p => p !== id) : [...picked, id]; };
  const done = () => { app.picking = null; app.editingPins = false; };

  const label = (chat: Chat) => `${chat.title}, ${joinNames(members(chat).map(nameOf))}, ${listTime(chat.updated)}${chat.unread ? ', unread' : ''}`;
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype's search field sits close under the bar (README: the design over the house look). -->
<nc-screen title={filter.id === 'all' ? 'Chats' : filter.title} ground="plain" data-screen="chats" data-testid="chats-list" style="--nc-search-after: -1px">
  {#if app.picking || app.editingPins}
    <!-- Selecting or editing pins: Done alone in the bar (the back button stays). -->
    <nc-bar-item system-item="done" prominent data-testid="mode-done" onclick={done}></nc-bar-item>
  {:else}
    <!-- The first trailing item is the outermost: compose at the edge (on a phone; on iPad it is in the right panel,
         STYLE-GUIDE rule 20), ⋯ beside it, as Mail. -->
    {#if app.compact}
      <nc-bar-item system-item="compose" aria-label="New Chat" data-testid="compose" onclick={() => openSheet({ kind: 'compose' })}></nc-bar-item>
    {/if}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
      <nc-action title="Select Chats" symbol="checkmark.circle" onselect={() => (app.picking = [])}></nc-action>
      <nc-action title="Edit Pins" symbol="pin" onselect={() => (app.editingPins = true)}></nc-action>
    </nc-bar-item>
  {/if}
  {#if app.picking}
    <!-- Selecting: Read, Archive and Delete spread across the bottom toolbar, greyed until something is ticked. -->
    {#if deleted}
      <nc-bar-item placement="toolbar" title="Restore" disabled={!picked.length || undefined}
        onclick={() => { update(picked, { deleted: false, archived: false }); app.picking = []; }}></nc-bar-item>
      <nc-bar-item placement="toolbar" system-item="flexibleSpace"></nc-bar-item>
      <nc-bar-item placement="toolbar" title="Delete" tint-color="systemRed" disabled={!picked.length || undefined}
        onclick={() => { app.alert = { kind: 'delete-forever', chats: picked }; app.picking = []; }}></nc-bar-item>
    {:else}
      <nc-bar-item placement="toolbar" title="Read" data-testid="pick-read" disabled={!picked.length || undefined}
        onclick={() => { update(picked, { unread: false }); app.picking = []; }}></nc-bar-item>
      <nc-bar-item placement="toolbar" system-item="flexibleSpace"></nc-bar-item>
      <nc-bar-item placement="toolbar" title={restoring ? 'Restore' : 'Archive'} data-testid="pick-archive" disabled={!picked.length || undefined}
        onclick={() => { update(picked, restoring ? { archived: false } : { archived: true, pinned: false }); app.picking = []; }}></nc-bar-item>
      <nc-bar-item placement="toolbar" system-item="flexibleSpace"></nc-bar-item>
      <nc-bar-item placement="toolbar" title="Delete" tint-color="systemRed" data-testid="pick-delete" disabled={!picked.length || undefined}
        onclick={() => { deleteChats(picked); app.picking = []; }}></nc-bar-item>
    {/if}
  {/if}
  <nc-search placeholder="Search" onsearch={(event: CustomEvent<{ text: string }>) => (query = event.detail.text)}></nc-search>

  {#if app.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Chats Didn’t Load', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: load })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Chats' })}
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
      <nc-list appearance="plain">
        <nc-section>
          {#each listed as chat (chat.id)}
            <nc-row aria-label={label(chat)} current={(!app.picking && !app.editingPins && !app.compact && app.selected === chat.id) || undefined}
              data-testid={'chat-' + chat.id} onselect={() => (app.picking ? togglePick(chat.id) : app.editingPins ? null : openChat(chat.id))}>
              <ChatRow title={chat.title} time={listTime(chat.updated)} subtitle={preview(chat, nameOf)} avatar={picture(chat, 40)} unread={chat.unread}
                chevron={app.compact && !app.picking && !app.editingPins} check={app.picking ? picked.includes(chat.id) : null}
                lead={app.editingPins ? { label: `${chat.pinned ? 'Unpin' : 'Pin'} ${chat.title}`, symbol: chat.pinned ? 'pin.slash.fill' : 'pin.fill',
                  color: chat.pinned ? 'var(--nc-color-system-gray, #8e8e93)' : 'var(--nc-color-system-orange, #ff9500)',
                  onselect: () => update([chat.id], { pinned: !chat.pinned }) } : null} />
              {#if !app.picking && !app.editingPins}
                <!-- The prototype's swipes: Pin or Unpin from the leading edge (orange); Delete (a full swipe) and Archive
                     (indigo) from the trailing edge. Archived and deleted chats swipe to Restore (and, deleted, Delete Now). -->
                {#if restoring}
                  {#if deleted}
                    <nc-action swipe="trailing" title="Delete Now" symbol="trash" destructive
                      onselect={() => (app.alert = { kind: 'delete-forever', chats: [chat.id] })}></nc-action>
                  {/if}
                  <nc-action swipe="trailing" title="Restore" symbol="arrow.uturn.backward" color="systemBlue"
                    onselect={() => update([chat.id], { archived: false, deleted: false })}></nc-action>
                {:else}
                  <nc-action swipe="leading" title={chat.pinned ? 'Unpin' : 'Pin'} symbol={chat.pinned ? 'pin.slash.fill' : 'pin.fill'} color="systemOrange"
                    onselect={() => update([chat.id], { pinned: !chat.pinned })}></nc-action>
                  <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => deleteChats([chat.id])}></nc-action>
                  <nc-action swipe="trailing" title="Archive" symbol="archivebox" color="systemIndigo"
                    onselect={() => update([chat.id], { archived: true, pinned: false })}></nc-action>
                {/if}
              {/if}
            </nc-row>
          {/each}
        </nc-section>
      </nc-list>
    {:else if !pinned.length}
      {#if needle}
        {@render empty({ image: 'magnifyingglass', text: `No Results for “${query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
      {:else}
        {@render empty({ image: filter.symbol, text: filter.id === 'all' ? 'No Chats' : `No ${filter.title}`,
          'secondary-text': filter.id === 'all' ? 'Chats you start appear here.' : filter.id === 'deleted' ? 'Deleted chats wait here until you delete them for good.' : 'Chats appear here when they match.' })}
      {/if}
    {/if}
  {/if}
</nc-screen>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
</style>
