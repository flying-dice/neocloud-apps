<script lang="ts">
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import Composer from '@neocloud/kit/patterns/Composer.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import ConversationHeader from '@neocloud/kit/patterns/ConversationHeader.svelte';
  import { groupMonogram } from '@neocloud/kit/patterns/icon-tile.js';
  import { EFFORTS, MODES, joinNames, members } from './model.ts';
  import { app, assistantById, canChatWith, detach, nameOf, openSheet, reasonFor, send, showHeader, stop, update } from './store.svelte.ts';
  import Transcript from './Transcript.svelte';
  import Attach from './Attach.svelte';
  import type { Attachment, Chat } from './types.ts';

  let { chat }: { chat: Chat } = $props();
  let picker: Attach | undefined;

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
      { title: 'Add Folder', symbol: 'folder', onselect: () => picker?.folder() },
      { title: 'Add Files or Photos', symbol: 'paperclip', onselect: () => picker?.files() },
    ] },
  ] });
</script>

{#snippet header()}
  <ConversationHeader name={heading} image={group ? groupMonogram(names, 50) : assistantById(chat.agent)?.picture || undefined}
    label={heading} onselect={() => showHeader(chat)} data-testid="conversation-header" />
{/snippet}

<!-- iPad (STYLE-GUIDE rules 19, 20): the expand button gives the conversation the whole window; compose sits top right. -->
<Screen title={chat.title} ground="plain" fill titleView={header} barHeight={88} barAppearance="opaque" back-button-display-mode="minimal"
  items={app.compact ? {} : {
    leading: [{ image: app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right',
      label: app.expanded ? 'Exit Full Screen' : 'Full Screen', testid: 'expand', onselect: () => (app.expanded = !app.expanded) }],
    trailing: [{ systemItem: 'compose', label: 'New Chat', testid: 'compose', onselect: () => openSheet({ kind: 'compose' }) }],
  }}
  data-screen="conversation" data-testid="conversation">
  {#if !live}
    <EmptyState symbol="info.circle" title="Chat Unavailable" message={reasonFor(chat.agent)} />
  {/if}
  <Transcript {chat} />
  <Attach bind:this={picker} key={chat.id} />
  <Composer value={app.drafts[chat.id] ?? ''} placeholder={group ? 'Message the group' : live ? `Message ${names[0]}` : 'Chat unavailable'}
    disabled={!live} working={chat.working} {menu} menuLabel="Add and options" dictation error={app.error}
    attachments={app.attachments[chat.id] ?? []} onremove={(attachment: Attachment) => detach(chat.id, attachment)}
    oninput={(text: string) => (app.drafts[chat.id] = text)} onsend={() => send(chat.id)} onstop={() => stop(chat.id)}
    data-testid="composer" testids={{ menu: 'composer-menu', field: 'composer-field', send: 'composer-send', stop: 'composer-stop', dictate: 'composer-dictate' }} />
</Screen>
