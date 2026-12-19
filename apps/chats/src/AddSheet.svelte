<script>
  import NavigationStack from '@neocloud/uikit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import RecipientField from '@neocloud/uikit/patterns/RecipientField.svelte';
  import { monogram } from '@neocloud/uikit/patterns/icon-tile.js';
  import { KINDS, members } from './model.js';
  import { addMembers, app, assistantById, canChatWith, chatById, closeSheet, reasonFor } from './store.svelte.js';

  let { sheet } = $props();

  // Messages' Add Contact (only assistants that can chat here can join): the chat's name, an Add: line taking one or more assistants, ⊕ for all of them, matches as
  // you type, and Done to add them. Adding to a one-to-one chat makes it a group.
  const chat = $derived(chatById(sheet.chat));
  let chosen = $state([]);
  let query = $state('');
  let browsing = $state(false);
  const left = $derived(chat ? app.assistants.filter(a => !members(chat).includes(a.id) && !chosen.includes(a.id)) : []);
  const matches = $derived(left.filter(a => browsing ? true : query.trim() && (a.name.toLowerCase().includes(query.trim().toLowerCase())
    || (KINDS[a.kind]?.title ?? '').toLowerCase().includes(query.trim().toLowerCase()))));
  const sections = $derived(matches.length ? [{ id: 'matches', rows: matches.map(a => ({
    id: 'add-' + a.id, title: a.name, avatar: a.picture || monogram(a.name, 40), subtitle: reasonFor(a.id) ?? KINDS[a.kind]?.title,
    disabled: !canChatWith(a.id), testid: 'add-' + a.id, onselect: () => { chosen = [...chosen, a.id]; query = ''; browsing = false; },
  })) }] : []);

  async function done() {
    await addMembers(chat.id, chosen);
    closeSheet('add');
    if (sheet.closes) closeSheet(sheet.closes);
  }
</script>

<NavigationStack bar="solid" largeTitles={false}>
  <Screen title={chat?.title ?? ''} ground="plain" items={{
    leading: [{ systemItem: 'cancel', testid: 'add-cancel', onselect: () => closeSheet('add') }],
    trailing: [{ systemItem: 'done', prominent: true, disabled: !chosen.length, testid: 'add-done', onselect: done }],
  }}>
    <RecipientField label="Add:" chips={chosen.map(id => ({ id, title: assistantById(id)?.name ?? '' }))} value={query} autofocus
      oninput={text => { query = text; if (text) browsing = false; }} onremove={chip => (chosen = chosen.filter(id => id !== chip.id))}
      onadd={() => { browsing = !browsing; query = ''; }} testids={{ field: 'add-field', add: 'add-browse' }} />
    {#if sections.length}
      <GroupedList appearance="plain" {sections} />
    {:else if query.trim()}
      <p class="none">No Results for “{query.trim()}”</p>
    {/if}
  </Screen>
</NavigationStack>

<style>
  .none { margin: 24px 16px; text-align: center; font: var(--ui-font-body); color: var(--ui-color-secondary-label); }
</style>
