<script lang="ts">
  import RecipientField from './RecipientField.svelte';
  import TileRow from './TileRow.svelte';
  import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import { KINDS, members } from './model.ts';
  import { addMembers, app, assistantById, canChatWith, chatById, closeSheet, reasonFor } from './store.svelte.ts';
  import type { SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'add'> } = $props();

  // Messages' Add Contact (only assistants that can chat here can join): the chat's name, an Add: line taking one or more assistants, ⊕ for all of them, matches as
  // you type, and Done to add them. Adding to a one-to-one chat makes it a group.
  const chat = $derived(chatById(sheet.chat));
  let chosen: number[] = $state([]);
  let query = $state('');
  let browsing = $state(false);
  const left = $derived(chat ? app.assistants.filter(a => !members(chat).includes(a.id) && !chosen.includes(a.id)) : []);
  const matches = $derived(left.filter(a => browsing ? true : query.trim() && (a.name.toLowerCase().includes(query.trim().toLowerCase())
    || (KINDS[a.kind]?.title ?? '').toLowerCase().includes(query.trim().toLowerCase()))));

  async function done() {
    if (chat) await addMembers(chat.id, chosen);
    closeSheet('add');
    if (sheet.closes) closeSheet(sheet.closes);
  }
</script>

<nc-stack>
  <nc-screen title={chat?.title ?? ''} ground="plain">
    <nc-bar-item system-item="cancel" placement="leading" data-testid="add-cancel" onclick={() => closeSheet('add')}></nc-bar-item>
    <nc-bar-item system-item="done" prominent disabled={!chosen.length || undefined} data-testid="add-done" onclick={done}></nc-bar-item>
    <RecipientField label="Add:" chips={chosen.map(id => ({ id, title: assistantById(id)?.name ?? '' }))} value={query} autofocus
      oninput={(text: string) => { query = text; if (text) browsing = false; }} onremove={(chip: { id: number }) => (chosen = chosen.filter(id => id !== chip.id))}
      onadd={() => { browsing = !browsing; query = ''; }} testids={{ field: 'add-field', add: 'add-browse' }} />
    {#if matches.length}
      <nc-list appearance="plain">
        <nc-section>
          {#each matches as a (a.id)}
            <nc-row disabled={!canChatWith(a.id) || undefined} aria-label={`${a.name}, ${reasonFor(a.id) ?? KINDS[a.kind]?.title}`} data-testid={'add-' + a.id}
              onselect={() => { chosen = [...chosen, a.id]; query = ''; browsing = false; }}>
              <TileRow avatar image={a.picture || monogram(a.name, 40)} title={a.name} subtitle={reasonFor(a.id) ?? KINDS[a.kind]?.title} disabled={!canChatWith(a.id)} />
            </nc-row>
          {/each}
        </nc-section>
      </nc-list>
    {:else if query.trim()}
      <p class="none">No Results for “{query.trim()}”</p>
    {/if}
  </nc-screen>
</nc-stack>

<style>
  .none { margin: 24px 16px; text-align: center; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
</style>
