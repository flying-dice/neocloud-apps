<script lang="ts">
  import { onMount } from 'svelte';
  import { app, chatById, closeAllSheets, deleteChats, deleteForever, load, openSheet } from './store.svelte.ts';
  import FiltersScreen from './FiltersScreen.svelte';
  import ChatsScreen from './ChatsScreen.svelte';
  import ConversationScreen from './ConversationScreen.svelte';
  import Sheets from './Sheets.svelte';
  import type { Alert } from './types.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): Filters, the Chats list and the conversation, a shell stack in each of
  // the kit's split view's columns. At rest Filters is hidden; the list's sidebar button shows it, and the
  // conversation's expand button hides the list. On a phone: one stack, Filters › Chats › the conversation. Going back
  // clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'filters') { app.filter = null; app.selected = null; app.picking = null; }
    if (shown === 'chats') app.selected = null;
  };
  const selected = $derived(chatById(app.selected));
  // The kit dismisses an alert before it runs the answer (as UIKit does, so an answer can present another alert), so a
  // dismissal clears the alert a task later, after the answer, and only if the answer hasn't put up another (#26).
  const dismissed = (alert: Alert | null) => () => setTimeout(() => { if (app.alert === alert) app.alert = null; });

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once. Expanded, the conversation has the whole window.
  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // Opened from Assistants' message button (?to=<id>): New Chat, addressed to that assistant.
  onMount(async () => {
    await load();
    const to = Number(new URLSearchParams(location.search).get('to'));
    if (to) openSheet({ kind: 'compose', to });
  });
</script>

<nc-app data-testid="chats">
  <!-- The kit picks how Filters comes out: tiled where all three fit, otherwise pushing the list and the conversation
       aside (displace) so the conversation keeps its width, as the prototype's automatic style does. -->
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped} toolbar={(!!app.picking && !app.selected) || undefined}>
        <FiltersScreen />
        {#if app.filter}<ChatsScreen />{/if}
        {#if app.filter && selected}<ConversationScreen chat={selected} />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><FiltersScreen /></nc-stack>
      <nc-stack slot="supplementary" toolbar={!!app.picking || undefined}><ChatsScreen /></nc-stack>
      <nc-stack slot="secondary">
        {#if selected}
          {#key selected.id}<ConversationScreen chat={selected} />{/key}
        {:else}
          <!-- Compose sits top right of the rightmost panel, open chat or not (STYLE-GUIDE rule 20). -->
          <nc-screen title="" ground="plain">
            <nc-bar-item system-item="compose" aria-label="New Chat" data-testid="compose" onclick={() => openSheet({ kind: 'compose' })}></nc-bar-item>
            <nc-content-unavailable-view image="message.fill" text="No Chat Selected" secondary-text="Pick a chat, or start one."></nc-content-unavailable-view>
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  <Sheets />

  <!-- The prototype's confirmation dialogs: action sheets, each choice the whole width. -->
  {#if app.alert?.kind === 'delete-chat'}
    {@const { chat } = app.alert}
    <nc-alert-controller presented preferred-style="actionSheet" title="Delete this conversation?"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const deleting = chat; app.alert = null; if (event.detail?.index === 0) { deleteChats([deleting]); closeAllSheets(); } }}
      ondidDismiss={dismissed(app.alert)}>
      <nc-alert-action title="Delete Conversation" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'delete-forever'}
    {@const { chats } = app.alert}
    <nc-alert-controller presented preferred-style="actionSheet"
      title={chats.length === 1 ? 'Delete this chat for good?' : `Delete ${chats.length} chats for good?`}
      message="You can’t undo this."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const deleting = chats; app.alert = null; if (event.detail?.index === 0) deleteForever(deleting); }}
      ondidDismiss={dismissed(app.alert)}>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={dismissed(app.alert)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
