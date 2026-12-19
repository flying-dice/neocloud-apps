<script>
  import NavigationStack from '@neocloud/uikit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import ProfileHeader from '@neocloud/uikit/patterns/ProfileHeader.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { KINDS, members } from './model.js';
  import { app, assistantById, canChatWith, chatById, closeSheet, openSheet, reasonFor } from './store.svelte.js';

  let { sheet } = $props();

  // An assistant's card, as Messages opens a contact's from a one-to-one chat: read-only here (Assistants edits it).
  // Opened from a chat, Add Assistant to Chat turns that chat into a group.
  const assistant = $derived(assistantById(sheet.assistant));
  const chat = $derived(sheet.chat ? chatById(sheet.chat) : null);
  // A field as the prototype's List shows one: 13 pt above and below its label and value.
  const field = (title, value) => ({ id: title, title, value: value || '—', stacked: true, pad: 13 });
  const sections = $derived(assistant ? [
    { id: 'fields', rows: [
      ...(assistant.kind === 'remote' ? [field('address', assistant.endpoint)] : []),
      ...(assistant.kind === 'container' ? [field('image', assistant.image)] : []),
      ...(assistant.kind !== 'remote' ? [field('command', assistant.command)] : []),
      field('work folder', assistant.folder),
    ] },
    // How many chats it is in, and why it can't chat here, if it can't.
    { id: 'chats', footer: reasonFor(assistant.id) ?? undefined,
      rows: [{ id: 'chats', title: 'Chats', value: app.chats.filter(c => !c.deleted && members(c).includes(assistant.id)).length }] },
    { id: 'actions', rows: [
      ...(chat ? [{ id: 'add', title: 'Add Assistant to Chat', symbol: 'person.badge.plus', action: true, testid: 'card-add',
        disabled: !app.assistants.some(other => !members(chat).includes(other.id) && canChatWith(other.id)),
        onselect: () => openSheet({ kind: 'add', chat: chat.id, closes: 'card' }) }] : []),
      { id: 'open', title: 'Open in Assistants', symbol: 'arrow.up.forward.app', action: true, testid: 'card-open',
        onselect: () => { location.href = new URL('../assistants/?assistant=' + assistant.id, document.baseURI).href; } },
    ] },
  ] : []);
</script>

<NavigationStack bar="solid" largeTitles={false}>
  <Screen title="" ground="grouped" items={{ trailing: [{ systemItem: 'done', prominent: true, testid: 'card-done', onselect: () => closeSheet('card') }] }}>
    {#if assistant}
      <ProfileHeader title={assistant.name} caption={KINDS[assistant.kind]?.title} image={assistant.picture || undefined} />
      <GroupedList appearance="insetGrouped" {sections} />
    {/if}
  </Screen>
</NavigationStack>
