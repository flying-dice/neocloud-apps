<script lang="ts">
  import ProfileHeader from './ProfileHeader.svelte';
  import { KINDS, members } from './model.ts';
  import { app, assistantById, canChatWith, chatById, closeSheet, openSheet, reasonFor } from './store.svelte.ts';
  import type { SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'card'> } = $props();

  // An assistant's card, as Messages opens a contact's from a one-to-one chat: read-only here (Assistants edits it).
  // Opened from a chat, Add Assistant to Chat turns that chat into a group.
  const assistant = $derived(assistantById(sheet.assistant));
  const chat = $derived(sheet.chat ? chatById(sheet.chat) : null);
  // Its fields, as the prototype's List shows them: each label small over its value.
  const fields = $derived(assistant ? [
    ...(assistant.kind === 'remote' ? [['address', assistant.endpoint]] : []),
    ...(assistant.kind === 'container' ? [['image', assistant.image]] : []),
    ...(assistant.kind !== 'remote' ? [['command', assistant.command]] : []),
    ['work folder', assistant.folder],
  ] as [string, string | null][] : []);
  const chatCount = $derived(assistant ? app.chats.filter(c => !c.deleted && members(c).includes(assistant.id)).length : 0);
  const canAdd = $derived(!!chat && app.assistants.some(other => !members(chat).includes(other.id) && canChatWith(other.id)));
</script>

<nc-stack>
  <nc-screen title="">
    <nc-bar-item system-item="done" prominent data-testid="card-done" onclick={() => closeSheet('card')}></nc-bar-item>
    {#if assistant}
      <ProfileHeader title={assistant.name} caption={KINDS[assistant.kind]?.title} image={assistant.picture || undefined} />
      <nc-list>
        <nc-section>
          {#each fields as [label, value] (label)}
            <nc-row aria-label={`${label}, ${value || '—'}`}>
              <span class="field"><span class="label">{label}</span><span class="value">{value || '—'}</span></span>
            </nc-row>
          {/each}
        </nc-section>
        <!-- How many chats it is in, and why it can't chat here, if it can't. -->
        <nc-section footer={reasonFor(assistant.id) ?? undefined}>
          <nc-row text="Chats" value={String(chatCount)}></nc-row>
        </nc-section>
        <nc-section>
          {#if chat}
            <nc-row text="Add Assistant to Chat" symbol="person.badge.plus" action disabled={!canAdd || undefined} data-testid="card-add"
              onselect={() => openSheet({ kind: 'add', chat: chat.id, closes: 'card' })}></nc-row>
          {/if}
          <nc-row text="Open in Assistants" symbol="arrow.up.forward.app" action data-testid="card-open"
            onselect={() => { location.href = new URL('../assistants/?assistant=' + assistant.id, document.baseURI).href; }}></nc-row>
        </nc-section>
      </nc-list>
    {/if}
  </nc-screen>
</nc-stack>

<style>
  /* A field as the prototype's List shows one: 13 pt above and below its label and value. */
  .field { display: grid; gap: 2px; padding: 13px 0; }
  .label { font: var(--nc-font-subheadline); color: var(--nc-color-label); }
  .value { font: var(--nc-font-body); color: var(--nc-tint, var(--nc-color-system-blue)); overflow-wrap: anywhere; }
</style>
