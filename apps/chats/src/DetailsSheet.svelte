<script lang="ts">
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import ProfileHeader from '@neocloud/kit/patterns/ProfileHeader.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import FormList from '@neocloud/kit/patterns/FormList.svelte';
  import { groupMonogram, monogram, stackedMonograms } from '@neocloud/kit/patterns/icon-tile.js';
  import { members } from './model.ts';
  import { app, canChatWith, chatById, closeSheet, nameOf, openSheet, removeMember, update } from './store.svelte.ts';
  import type { SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'details'> } = $props();

  // Messages' group details: the group's picture and name with Change Name and Photo, "N Assistants" opening onto the
  // members and Add Assistant, Hide Alerts, and Delete this Conversation.
  const chat = $derived(chatById(sheet.chat));
  let open = $state(false);
  let renaming = $state(false);
  let name = $state('');

  const ids = $derived(chat ? members(chat) : []);
  const sections = $derived(chat ? [
    { id: 'people', rows: [
      // The prototype's members row: the overlapped pictures, "N Assistants" over their names, and a circled chevron
      // that turns down while the members show.
      { id: 'people', tileRow: true, title: `${ids.length} ${ids.length === 1 ? 'Assistant' : 'Assistants'}`, subtitle: ids.map(nameOf).join(', '),
        avatar: stackedMonograms(ids.map(nameOf)).src, avatarWidth: stackedMonograms(ids.map(nameOf)).width, expand: open, testid: 'details-people', onselect: () => (open = !open) },
      ...(open ? ids.map(id => ({ id: 'member-' + id, title: nameOf(id), avatar: monogram(nameOf(id), 36), accessory: 'chevron',
        testid: 'member-' + id, onselect: () => openSheet({ kind: 'card', assistant: id }),
        // The chat's own assistant stays; another member can be removed.
        swipe: id !== chat.agent ? { trailing: [{ title: 'Remove', destructive: true, onselect: () => removeMember(chat.id, id) }] } : undefined })) : []),
      ...(open ? [{ id: 'add', title: 'Add Assistant', symbol: 'plus.circle', testid: 'details-add',
        disabled: !app.assistants.some(assistant => !ids.includes(assistant.id) && canChatWith(assistant.id)),
        onselect: () => openSheet({ kind: 'add', chat: chat.id }) }] : []),
    ] },
    { id: 'alerts', rows: [{ id: 'mute', title: 'Hide Alerts', accessory: 'switch', on: !!chat.muted, onchange: (_: unknown, on: boolean) => update([chat.id], { muted: on }) }] },
    { id: 'delete', rows: [{ id: 'delete', title: 'Delete this Conversation', destructive: true, testid: 'details-delete',
      onselect: () => (app.alert = { kind: 'delete-chat', chat: chat.id }) }] },
  ] : []);
</script>

<NavigationStack bar="solid" largeTitles={false}>
  <Screen title="" ground="grouped" items={{ trailing: [{ systemItem: 'done', prominent: true, testid: 'details-done', onselect: () => closeSheet('details') }] }}>
    {#if chat}
      <!-- The prototype's group portrait: 96 pt in a 110 pt frame with its members around it, 4 pt more below. -->
      <ProfileHeader title={chat.title} titleStyle="title1" imageMargin="11px 9px" style="padding-bottom: 12px" image={groupMonogram(ids.map(nameOf), 96)}
        link={{ title: 'Change Name and Photo', onselect: () => { name = chat.title; renaming = !renaming; } }} />
      {#if renaming}
        <FormList sections={[{ id: 'rename', footer: 'The name everyone in the chat sees.', rows: [
          { id: 'name', placeholder: 'Name', value: name, oninput: (text: string) => (name = text) },
          { id: 'save', kind: 'action', label: 'Save Name', disabled: !name.trim(), onselect: () => { update([chat.id], { title: name.trim() }); renaming = false; } },
        ] }]} />
      {/if}
      <GroupedList appearance="insetGrouped" {sections} />
    {/if}
  </Screen>
</NavigationStack>
