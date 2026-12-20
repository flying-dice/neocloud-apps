<script lang="ts">
  import { onMount } from 'svelte';
  import { app, assistantById, closeEditor, load, removeAssistant } from './store.svelte.ts';
  import ListsScreen from './ListsScreen.svelte';
  import AssistantsScreen from './AssistantsScreen.svelte';
  import CardScreen from './CardScreen.svelte';
  import Editor from './Editor.svelte';
  import LogsSheet from './LogsSheet.svelte';

  // Contacts' layout. On iPad: Lists with the open list pushed on it, beside the card (the kit's split view, a shell
  // stack in each column). On a phone: one stack, Lists › the list › the card. Going back clears what was open, so the
  // screen shown matches the state.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'lists') { app.scope = null; app.selected = null; }
    if (shown === 'list') app.selected = null;
  };
  const selected = $derived(assistantById(app.selected));

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only
  // the one showing is rendered, so each screen is on the page once.
  function columns(split: HTMLElement & { isCollapsed?: boolean }) {
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    split.addEventListener('didCollapse', collapse);
    split.addEventListener('didExpand', expand);
    app.compact = !!split.isCollapsed;
    return () => { split.removeEventListener('didCollapse', collapse); split.removeEventListener('didExpand', expand); };
  }
  onMount(load);
</script>

{#snippet lists()}
  <ListsScreen />
  {#if app.scope}<AssistantsScreen />{/if}
{/snippet}

<nc-app data-testid="assistants">
  <nc-split-view-controller preferred-display-mode="oneBesideSecondary" preferred-primary-column-width="360" {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        {@render lists()}
        {#if app.scope && selected}<CardScreen assistant={selected} />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary" onpop={popped}>{@render lists()}</nc-stack>
      <nc-stack slot="secondary">
        {#if selected}
          {#key selected.id}<CardScreen assistant={selected} />{/key}
        {:else}
          <nc-screen title="">
            <nc-content-unavailable-view image="person.crop.circle" text="No Assistant Selected"
              secondary-text="Pick an assistant, or add one."></nc-content-unavailable-view>
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.editor}<Editor />{/if}
  {#if app.logs}<LogsSheet />{/if}

  {#if app.alert?.kind === 'discard'}
    <!-- As the prototype and iOS 18 Contacts ask: an action sheet, so each choice has the whole width. -->
    <nc-alert-controller presented preferred-style="actionSheet" message="Are you sure you want to discard your changes?"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.alert = null; if (event.detail?.index === 0) closeEditor(); }}
      ondidDismiss={() => (app.alert = null)}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'delete'}
    {@const { id } = app.alert}
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${assistantById(id)?.name ?? ''}”?`}
      message="This removes the assistant and its chats."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) removeAssistant(id); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'delete') app.alert = null; }}>
      <nc-alert-action title="Delete Assistant" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={() => (app.alert = null)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
