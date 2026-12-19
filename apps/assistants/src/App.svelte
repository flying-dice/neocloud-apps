<script lang="ts">
  import { deviceIdiom } from '@neocloud/kit/patterns/idiom.js';
  import { onMount } from 'svelte';
  import SplitView from '@neocloud/kit/patterns/SplitView.svelte';
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import ConfirmAlert from '@neocloud/kit/patterns/ConfirmAlert.svelte';
  import NoticeAlert from '@neocloud/kit/patterns/NoticeAlert.svelte';
  import { app, assistantById, closeEditor, load, removeAssistant } from './store.svelte.ts';
  import ListsScreen from './ListsScreen.svelte';
  import AssistantsScreen from './AssistantsScreen.svelte';
  import CardScreen from './CardScreen.svelte';
  import Editor from './Editor.svelte';
  import LogsSheet from './LogsSheet.svelte';

  // Contacts' layout. On iPad: Lists with the open list pushed on it, beside the card. On a phone: one stack, Lists ›
  // the list › the card. Going back clears what was open, so the screen shown matches the state.
  const popped = (screen?: HTMLElement) => {
    const shown = screen?.dataset.screen;
    if (shown === 'lists') { app.scope = null; app.selected = null; }
    if (shown === 'list') app.selected = null;
  };
  const selected = $derived(assistantById(app.selected));
  onMount(load);
</script>

<nc-window user-interface-idiom={deviceIdiom()} tint-color="systemBlue" data-testid="assistants">
  <SplitView oncollapse={(collapsed: boolean) => (app.compact = collapsed)} sidebarWidth={360}>
    {#snippet primary()}
      <NavigationStack bar="solid" column="primary" onpop={popped}>
        <ListsScreen />
        {#if app.scope}<AssistantsScreen />{/if}
      </NavigationStack>
    {/snippet}
    {#snippet secondary()}
      <NavigationStack bar="solid" column="secondary" largeTitles={false}>
        {#if selected}
          {#key selected.id}<CardScreen assistant={selected} />{/key}
        {:else}
          <Screen title="" ground="grouped">
            <EmptyState symbol="person.crop.circle" title="No Assistant Selected" message="Pick an assistant, or add one." />
          </Screen>
        {/if}
      </NavigationStack>
    {/snippet}
    {#snippet compact()}
      <NavigationStack bar="solid" column="compact" onpop={popped}>
        <ListsScreen />
        {#if app.scope}<AssistantsScreen />{/if}
        {#if app.scope && selected}<CardScreen assistant={selected} />{/if}
      </NavigationStack>
    {/snippet}
  </SplitView>

  {#if app.editor}<Editor />{/if}
  {#if app.logs}<LogsSheet />{/if}

  {#if app.alert?.kind === 'discard'}
    <ConfirmAlert title="Discard changes?" message="Your changes to this assistant will be lost." cancelTitle="Keep Editing"
      confirmTitle="Discard Changes" onconfirm={() => { app.alert = null; closeEditor(); }} oncancel={() => (app.alert = null)} />
  {:else if app.alert?.kind === 'delete'}
    {@const { id } = app.alert}
    <ConfirmAlert title={`Delete “${assistantById(id)?.name ?? ''}”?`}
      message="This removes the assistant and its chats." confirmTitle="Delete Assistant"
      onconfirm={() => removeAssistant(id)} oncancel={() => (app.alert = null)} />
  {:else if app.alert?.kind === 'notice'}
    <NoticeAlert title={app.alert.title} message={app.alert.message} ondismiss={() => (app.alert = null)} />
  {/if}
</nc-window>

<style>
  :global(body) { margin: 0; }
</style>
