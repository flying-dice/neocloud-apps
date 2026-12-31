<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import RecipientField from './RecipientField.svelte';
  import Composer from './Composer.svelte';
  import TileRow from './TileRow.svelte';
  import { EFFORTS, KINDS, MODES } from './model.ts';
  import { app, assistantById, canChatWith, closeSheet, detach, reasonFor, startChat } from './store.svelte.ts';
  import Attach from './Attach.svelte';
  import type { Attachment, SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'compose'> } = $props();
  let picker: Attach | undefined;

  // Messages' New Message: the To: line (one assistant for now), what the typing matches beneath it, and the composer.
  // A chat exists only once its first message is sent.
  // The To: line starts with the sheet's recipient, if it was opened for one; after that it is the person's to change.
  // svelte-ignore state_referenced_locally
  let to: number[] = $state(sheet.to ? [sheet.to] : []);
  let query = $state('');
  const LIMIT = 1;
  // Every assistant by name, as Messages suggests contacts; those that can't chat here are dimmed, with why.
  const suggestions = $derived(to.length >= LIMIT ? [] : app.assistants
    .filter(assistant => !to.includes(assistant.id) && (!query.trim() || assistant.name.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name)));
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
      { title: 'Add Folder', symbol: 'folder', onselect: () => picker?.folder() },
      { title: 'Add Files or Photos', symbol: 'paperclip', onselect: () => picker?.files() },
    ] },
  ] });
</script>

<nc-stack>
  <nc-screen title="New Chat" ground="plain">
    <nc-bar-item system-item="cancel" placement="leading" data-testid="compose-cancel" onclick={() => closeSheet('compose')}></nc-bar-item>
    <div class="fill">
      <RecipientField label="To:" chips={to.map(id => ({ id, title: assistantById(id)?.name ?? '' }))} value={query} limit={LIMIT} autofocus={!to.length}
        oninput={(text: string) => (query = text)} onremove={(chip: { id: number }) => (to = to.filter(id => id !== chip.id))} testids={{ field: 'compose-to' }} />
      {#if suggestions.length}
        <!-- Each as the prototype lists it: its kind's tile, its name, and its address or kind (or why it can't chat). -->
        <nc-list appearance="plain">
          <nc-section>
            {#each suggestions as assistant (assistant.id)}
              <nc-row disabled={!canChatWith(assistant.id) || undefined} data-testid={'suggest-' + assistant.id}
                aria-label={`${assistant.name}, ${reasonFor(assistant.id) ?? (assistant.kind === 'remote' ? assistant.endpoint : KINDS[assistant.kind]?.title)}`}
                onselect={() => { to = [...to, assistant.id]; query = ''; }}>
                <TileRow image={iconTile(KINDS[assistant.kind]?.symbol ?? 'globe', KINDS[assistant.kind]?.tint)} title={assistant.name}
                  subtitle={reasonFor(assistant.id) ?? (assistant.kind === 'remote' ? assistant.endpoint : KINDS[assistant.kind]?.title)}
                  disabled={!canChatWith(assistant.id)} />
              </nc-row>
            {/each}
          </nc-section>
        </nc-list>
      {/if}
      <Attach bind:this={picker} key="new" />
      <Composer value={app.drafts.new ?? ''} placeholder={recipient ? `Message ${recipient.name}` : 'Message'} disabled={!live}
        {menu} menuLabel="Add and options" dictation error={app.error || (recipient && reasonFor(recipient.id)) || ''}
        attachments={app.attachments.new ?? []} onremove={(attachment: Attachment) => detach('new', attachment)}
        oninput={(text: string) => (app.drafts.new = text)} onsend={() => recipient && startChat(recipient.id)}
        testids={{ field: 'compose-field', send: 'compose-send' }} />
    </div>
  </nc-screen>
</nc-stack>

<style>
  /* The space between the bars, so the composer sits at its foot. */
  .fill { display: flex; flex-direction: column; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
