<script lang="ts">
  import { deviceIdiom } from '@neocloud/kit/patterns/idiom.js';
  import { onMount } from 'svelte';
  import SplitView from '@neocloud/kit/patterns/SplitView.svelte';
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import ConfirmAlert from '@neocloud/kit/patterns/ConfirmAlert.svelte';
  import NoticeAlert from '@neocloud/kit/patterns/NoticeAlert.svelte';
  import { app, chatById, closeAllSheets, deleteChats, deleteForever, load, openSheet } from './store.svelte.ts';
  import FiltersScreen from './FiltersScreen.svelte';
  import ChatsScreen from './ChatsScreen.svelte';
  import ConversationScreen from './ConversationScreen.svelte';
  import Sheets from './Sheets.svelte';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): Filters, the Chats list and the conversation. At rest Filters is
  // hidden; the list's sidebar button shows it, and the conversation's expand button hides the list. On a phone: one
  // stack, Filters › Chats › the conversation. Going back clears what was open.
  const popped = (screen?: HTMLElement) => {
    const shown = screen?.dataset.screen;
    if (shown === 'filters') { app.filter = null; app.selected = null; app.picking = null; }
    if (shown === 'chats') app.selected = null;
  };
  const selected = $derived(chatById(app.selected));

  // Opened from Assistants' message button (?to=<id>): New Chat, addressed to that assistant.
  onMount(async () => {
    await load();
    const to = Number(new URLSearchParams(location.search).get('to'));
    if (to) openSheet({ kind: 'compose', to });
  });
</script>

<nc-window user-interface-idiom={deviceIdiom()} tint-color="systemBlue" data-testid="chats">
  <SplitView oncollapse={(collapsed: boolean) => (app.compact = collapsed)} sidebarWidth={320} listWidth={380} expanded={app.expanded}>
    {#snippet primary()}
      <NavigationStack bar="solid" column="primary">
        <FiltersScreen />
      </NavigationStack>
    {/snippet}
    {#snippet supplementary()}
      <NavigationStack bar="solid" column="supplementary" toolbar={!!app.picking}>
        <ChatsScreen />
      </NavigationStack>
    {/snippet}
    {#snippet secondary()}
      <NavigationStack bar="solid" column="secondary" largeTitles={false}>
        {#if selected}
          {#key selected.id}<ConversationScreen chat={selected} />{/key}
        {:else}
          <!-- Compose sits top right of the rightmost panel, open chat or not (STYLE-GUIDE rule 20). -->
          <Screen title="" ground="plain" items={{ trailing: [{ systemItem: 'compose', label: 'New Chat', testid: 'compose', onselect: () => openSheet({ kind: 'compose' }) }] }}>
            <EmptyState symbol="message.fill" title="No Chat Selected" message="Pick a chat, or start one." />
          </Screen>
        {/if}
      </NavigationStack>
    {/snippet}
    {#snippet compact()}
      <NavigationStack bar="solid" column="compact" onpop={popped} toolbar={!!app.picking && !app.selected}>
        <FiltersScreen />
        {#if app.filter}<ChatsScreen />{/if}
        {#if app.filter && selected}<ConversationScreen chat={selected} />{/if}
      </NavigationStack>
    {/snippet}
  </SplitView>

  <Sheets />

  {#if app.alert?.kind === 'delete-chat'}
    {@const { chat } = app.alert}
    <ConfirmAlert title="Delete this conversation?" message="It moves to Recently Deleted." confirmTitle="Delete Conversation"
      onconfirm={() => { deleteChats([chat]); app.alert = null; closeAllSheets(); }}
      oncancel={() => (app.alert = null)} />
  {:else if app.alert?.kind === 'delete-forever'}
    {@const { chats } = app.alert}
    <ConfirmAlert title={chats.length === 1 ? 'Delete this chat for good?' : `Delete ${chats.length} chats for good?`}
      message="This can't be undone: the messages and the assistant's workspace for it are removed." confirmTitle="Delete"
      onconfirm={() => { deleteForever(chats); app.alert = null; }} oncancel={() => (app.alert = null)} />
  {:else if app.alert?.kind === 'notice'}
    <NoticeAlert title={app.alert.title} message={app.alert.message} ondismiss={() => (app.alert = null)} />
  {/if}
</nc-window>

<style>
  :global(body) { margin: 0; }
</style>
