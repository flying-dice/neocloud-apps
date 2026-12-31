<script lang="ts">
  import Composer from './Composer.svelte';
  import ConversationHeader from './ConversationHeader.svelte';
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
  // submenu with its current value under it), then the assistant's commands, a folder, and files or photos. Those last
  // are for a message, so a chat whose assistant can't run here has only its settings.
  const menu = $derived({ items: [
    { inline: true, items: [
      { title: 'Permission Mode', subtitle: chat.mode ?? 'Ask', symbol: 'lock.shield', single: true,
        items: MODES.map(mode => ({ title: mode, checked: (chat.mode ?? 'Ask') === mode, onselect: () => update([chat.id], { mode }) })) },
      { title: 'Effort', subtitle: chat.effort ?? 'Medium', symbol: 'gauge.with.dots.needle.33percent', single: true,
        items: EFFORTS.map(effort => ({ title: effort, checked: (chat.effort ?? 'Medium') === effort, onselect: () => update([chat.id], { effort }) })) },
    ] },
    ...(live ? [{ inline: true, items: [
      { title: 'Slash Commands', symbol: 'slash.circle', onselect: () => openSheet({ kind: 'commands', chat: chat.id }) },
      { title: 'Add Folder', symbol: 'folder', onselect: () => picker?.folder() },
      { title: 'Add Files or Photos', symbol: 'paperclip', onselect: () => picker?.files() },
    ] }] : []),
  ] });
</script>

<!-- iPad (STYLE-GUIDE rules 19, 20): the expand button gives the conversation the whole window; compose sits top right.
     Messages' header: the picture over the name in the bar's title, the bar 88 pt tall and solid at the top. -->
<nc-screen title={chat.title} ground="plain" scroll-edge-appearance="opaque" back-button-display-mode="minimal"
  style="--nc-m-navigation-bar-height: 88px" data-screen="conversation" data-testid="conversation">
  <div slot="title-view" class="title-view">
    <ConversationHeader name={heading} image={group ? groupMonogram(names, 50) : assistantById(chat.agent)?.picture || undefined}
      label={heading} onselect={() => showHeader(chat)} data-testid="conversation-header" />
  </div>
  {#if !app.compact}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
    <nc-bar-item system-item="compose" aria-label="New Chat" data-testid="compose" onclick={() => openSheet({ kind: 'compose' })}></nc-bar-item>
  {/if}
  <!-- The space between the bars, so the composer sits at its foot. -->
  <div class="fill">
    {#if !live}
      <nc-content-unavailable-view image="info.circle" text="Chat Unavailable" secondary-text={reasonFor(chat.agent)}></nc-content-unavailable-view>
    {/if}
    <Transcript {chat} />
    <Attach bind:this={picker} key={chat.id} />
    <Composer value={app.drafts[chat.id] ?? ''} placeholder={group ? 'Message the group' : live ? `Message ${names[0]}` : 'Chat unavailable'}
      disabled={!live} working={chat.working} {menu} menuLabel="Add and options" menuDisabled={false} dictation error={app.error}
      attachments={app.attachments[chat.id] ?? []} onremove={(attachment: Attachment) => detach(chat.id, attachment)}
      oninput={(text: string) => (app.drafts[chat.id] = text)} onsend={() => send(chat.id)} onstop={() => stop(chat.id)}
      data-testid="composer" testids={{ menu: 'composer-menu', field: 'composer-field', send: 'composer-send', stop: 'composer-stop', dictate: 'composer-dictate' }} />
  </div>
</nc-screen>

<style>
  .title-view { display: grid; justify-items: center; }
  /* The window's height (it shrinks above the keyboard; 100dvh doesn't on iOS) less the bars the screen passes down. */
  .fill { display: flex; flex-direction: column; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
