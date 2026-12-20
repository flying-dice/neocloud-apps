<script lang="ts">
  import ProfileHeader from './ProfileHeader.svelte';
  import TileRow from './TileRow.svelte';
  import { groupMonogram, monogram, stackedMonograms } from '@neocloud/kit/patterns/icon-tile.js';
  import { members } from './model.ts';
  import { app, canChatWith, chatById, closeSheet, nameOf, openSheet, removeMember, update } from './store.svelte.ts';
  import type { SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'details'> } = $props();

  // Messages' group details: the group's picture and name with Change Name and Photo, "N Assistants" opening onto the
  // members and Add Assistant, Hide Alerts, and Delete this Conversation.
  const chat = $derived(chatById(sheet.chat));
  let open = $state(false);
  let renaming = $state(false);
  let name = $state('');

  const ids = $derived(chat ? members(chat) : []);
  const people = $derived(stackedMonograms(ids.map(nameOf)));
  const canAdd = $derived(app.assistants.some(assistant => !ids.includes(assistant.id) && canChatWith(assistant.id)));
  /** The text field's text and edits; written in only while it isn't being edited, so typing isn't reset. */
  const edits = (field: HTMLElement & { text?: string }) => {
    if (!field.matches(':focus-within') && field.text !== name) field.text = name;
    const changed = (event: Event) => { name = (event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? ''; };
    field.addEventListener('editingChanged', changed);
    return () => field.removeEventListener('editingChanged', changed);
  };
</script>

<nc-stack>
  <nc-screen title="">
    <nc-bar-item system-item="done" prominent data-testid="details-done" onclick={() => closeSheet('details')}></nc-bar-item>
    {#if chat}
      <!-- The prototype's group portrait: 96 pt in a 110 pt frame with its members around it, 4 pt more below. -->
      <ProfileHeader title={chat.title} titleStyle="title1" imageMargin="11px 9px" style="padding-bottom: 12px" image={groupMonogram(ids.map(nameOf), 96)}
        link={{ title: 'Change Name and Photo', onselect: () => { name = chat.title; renaming = !renaming; } }} />
      <nc-list>
        {#if renaming}
          <nc-section footer="The name everyone in the chat sees.">
            <nc-row><nc-text-field class="fill" border-style="none" placeholder="Name" aria-label="Name" {@attach edits}></nc-text-field></nc-row>
            <nc-row text="Save Name" action disabled={!name.trim() || undefined}
              onselect={() => { if (!name.trim()) return; update([chat.id], { title: name.trim() }); renaming = false; }}></nc-row>
          </nc-section>
        {/if}
        <nc-section>
          <!-- The prototype's members row: the overlapped pictures, "N Assistants" over their names, and a circled chevron
               that turns down while the members show. -->
          <nc-row aria-label={`${ids.length} ${ids.length === 1 ? 'Assistant' : 'Assistants'}, ${ids.map(nameOf).join(', ')}`} data-testid="details-people" onselect={() => (open = !open)}>
            <TileRow avatar image={people.src} width={people.width} title={`${ids.length} ${ids.length === 1 ? 'Assistant' : 'Assistants'}`}
              subtitle={ids.map(nameOf).join(', ')} expand={open} />
          </nc-row>
          {#if open}
            {#each ids as id (id)}
              <nc-row accessory="chevron" aria-label={nameOf(id)} data-testid={'member-' + id} onselect={() => openSheet({ kind: 'card', assistant: id })}>
                <TileRow avatar image={monogram(nameOf(id), 36)} title={nameOf(id)} />
                <!-- The chat's own assistant stays; another member can be removed. -->
                {#if id !== chat.agent}
                  <nc-action swipe="trailing" title="Remove" destructive onselect={() => removeMember(chat.id, id)}></nc-action>
                {/if}
              </nc-row>
            {/each}
            <nc-row text="Add Assistant" symbol="plus.circle" disabled={!canAdd || undefined} data-testid="details-add"
              onselect={() => openSheet({ kind: 'add', chat: chat.id })}></nc-row>
          {/if}
        </nc-section>
        <nc-section>
          <nc-row text="Hide Alerts" accessory="switch" on={!!chat.muted || undefined}
            onchange={(event: CustomEvent<{ on: boolean }>) => update([chat.id], { muted: event.detail.on })}></nc-row>
        </nc-section>
        <nc-section>
          <nc-row text="Delete this Conversation" destructive data-testid="details-delete"
            onselect={() => (app.alert = { kind: 'delete-chat', chat: chat.id })}></nc-row>
        </nc-section>
      </nc-list>
    {/if}
  </nc-screen>
</nc-stack>

<style>
  .fill { width: 100%; }
</style>
