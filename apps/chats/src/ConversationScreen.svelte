<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import Composer from '@neocloud/uikit/patterns/Composer.svelte';
  import EmptyState from '@neocloud/uikit/patterns/EmptyState.svelte';
  import ConversationHeader from '@neocloud/uikit/patterns/ConversationHeader.svelte';
  import { groupMonogram } from '@neocloud/uikit/patterns/icon-tile.js';
  import { EFFORTS, MODES, joinNames, members } from './model.js';
  import { app, assistantById, canChatWith, detach, nameOf, openSheet, reasonFor, send, showHeader, stop, update } from './store.svelte.js';
  import Transcript from './Transcript.svelte';
  import Attach from './Attach.svelte';

  let { chat } = $props();
  let picker;

  const group = $derived(members(chat).length > 1);
  const names = $derived(members(chat).map(nameOf));
  // A group's header reads "A & B" (Messages), over the members' pictures.
  const heading = $derived(joinNames(names));
  const live = $derived(canChatWith(chat.agent));

  // The + menu, as the prototype shows it opening up from the composer: the chat's permission mode and effort (each a
  // submenu with its current value under it), then the assistant's commands, a folder, and files or photos.
  const menu = $derived({ items: [
    { inline: true, items: [
      { title: 'Permission Mode', subtitle: chat.mode ?? 'Ask', symbol: 'lock.shield', single: true,
        items: MODES.map(mode => ({ title: mode, checked: (chat.mode ?? 'Ask') === mode, onselect: () => update([chat.id], { mode }) })) },
      { title: 'Effort', subtitle: chat.effort ?? 'Medium', symbol: 'gauge.with.dots.needle.33percent', single: true,
        items: EFFORTS.map(effort => ({ title: effort, checked: (chat.effort ?? 'Medium') === effort, onselect: () => update([chat.id], { effort }) })) },
    ] },
    { inline: true, items: [
      { title: 'Slash Commands', symbol: 'slash.circle', onselect: () => openSheet({ kind: 'commands', chat: chat.id }) },
      { title: 'Add Folder', symbol: 'folder', onselect: () => picker.folder() },
      { title: 'Add Files or Photos', symbol: 'paperclip', onselect: () => picker.files() },
    ] },
  ] });
</script>

{#snippet header()}
  <ConversationHeader name={heading} image={group ? groupMonogram(names, 50) : assistantById(chat.agent)?.picture || undefined}
    label={heading} onselect={() => showHeader(chat)} data-testid="conversation-header" />
{/snippet}

<Screen title={chat.title} ground="plain" fill titleView={header} barHeight={88} barAppearance="default" back-button-display-mode="minimal"
  data-screen="conversation" data-testid="conversation">
  {#if !live}
    <EmptyState symbol="info.circle" title="Chat Unavailable" message={reasonFor(chat.agent)} />
  {/if}
  <Transcript {chat} />
  <Attach bind:this={picker} key={chat.id} />
  <Composer value={app.drafts[chat.id] ?? ''} placeholder={group ? 'Message the group' : live ? `Message ${names[0]}` : 'Chat unavailable'}
    disabled={!live} working={chat.working} {menu} menuLabel="Add and options" dictation error={app.error}
    attachments={app.attachments[chat.id] ?? []} onremove={attachment => detach(chat.id, attachment)}
    oninput={text => (app.drafts[chat.id] = text)} onsend={() => send(chat.id)} onstop={() => stop(chat.id)}
    data-testid="composer" testids={{ menu: 'composer-menu', field: 'composer-field', send: 'composer-send', stop: 'composer-stop', dictate: 'composer-dictate' }} />
</Screen>
