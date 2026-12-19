<script>
  import NavigationStack from '@neocloud/uikit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import RecipientField from '@neocloud/uikit/patterns/RecipientField.svelte';
  import Composer from '@neocloud/uikit/patterns/Composer.svelte';
  import { EFFORTS, KINDS, MODES } from './model.js';
  import { app, assistantById, canChatWith, closeSheet, detach, reasonFor, startChat } from './store.svelte.js';
  import Attach from './Attach.svelte';

  let { sheet } = $props();
  let picker;

  // Messages' New Message: the To: line (one assistant for now), what the typing matches beneath it, and the composer.
  // A chat exists only once its first message is sent.
  let to = $state(sheet.to ? [sheet.to] : []);
  let query = $state('');
  const LIMIT = 1;
  // Every assistant by name, as Messages suggests contacts; those that can't chat here are dimmed, with why.
  const suggestions = $derived(to.length >= LIMIT ? [] : app.assistants
    .filter(assistant => !to.includes(assistant.id) && (!query.trim() || assistant.name.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name)));
  // Each as the prototype lists it: its kind's tile, its name, and its address or kind (or why it can't chat).
  const sections = $derived(suggestions.length ? [{ id: 'suggestions', rows: suggestions.map(assistant => ({
    id: 'suggest-' + assistant.id, title: assistant.name, tileRow: true, symbol: KINDS[assistant.kind]?.symbol ?? 'globe', tile: KINDS[assistant.kind]?.tint,
    subtitle: reasonFor(assistant.id) ?? (assistant.kind === 'remote' ? assistant.endpoint : KINDS[assistant.kind]?.title), disabled: !canChatWith(assistant.id),
    testid: 'suggest-' + assistant.id, onselect: () => { to = [...to, assistant.id]; query = ''; },
  })) }] : []);
  const recipient = $derived(assistantById(to[0]));
  const live = $derived(!!recipient && canChatWith(recipient.id));

  // The same + menu as a chat's (ConversationScreen), for the chat this message starts.
  const menu = $derived({ items: [
    { inline: true, items: [
      { title: 'Permission Mode', subtitle: app.mode, symbol: 'lock.shield', single: true,
        items: MODES.map(mode => ({ title: mode, checked: app.mode === mode, onselect: () => (app.mode = mode) })) },
      { title: 'Effort', subtitle: app.effort, symbol: 'gauge.with.dots.needle.33percent', single: true,
        items: EFFORTS.map(effort => ({ title: effort, checked: app.effort === effort, onselect: () => (app.effort = effort) })) },
    ] },
    { inline: true, items: [
      { title: 'Add Folder', symbol: 'folder', onselect: () => picker.folder() },
      { title: 'Add Files or Photos', symbol: 'paperclip', onselect: () => picker.files() },
    ] },
  ] });
</script>

<NavigationStack bar="solid" largeTitles={false}>
  <Screen title="New Chat" ground="plain" fill items={{ leading: [{ systemItem: 'cancel', testid: 'compose-cancel', onselect: () => closeSheet('compose') }] }}>
    <RecipientField label="To:" chips={to.map(id => ({ id, title: assistantById(id)?.name ?? '' }))} value={query} limit={LIMIT} autofocus={!to.length}
      oninput={text => (query = text)} onremove={chip => (to = to.filter(id => id !== chip.id))} testids={{ field: 'compose-to' }} />
    {#if sections.length}<GroupedList appearance="plain" {sections} />{/if}
    <Attach bind:this={picker} key="new" />
    <Composer value={app.drafts.new ?? ''} placeholder={recipient ? `Message ${recipient.name}` : 'Message'} disabled={!live}
      {menu} menuLabel="Add and options" dictation error={app.error}
      attachments={app.attachments.new ?? []} onremove={attachment => detach('new', attachment)}
      oninput={text => (app.drafts.new = text)} onsend={() => startChat(recipient.id)}
      testids={{ field: 'compose-field', send: 'compose-send' }} />
  </Screen>
</NavigationStack>
