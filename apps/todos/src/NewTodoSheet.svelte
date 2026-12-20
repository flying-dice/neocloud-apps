<script lang="ts">
  import { NCCellAccessory, action, menu } from '@neocloud/kit';
  import AutoText from './AutoText.svelte';
  import TileLabel from './TileLabel.svelte';
  import { app, addFromSheet, closeSheet, sheetGone } from './store.svelte.ts';
  import { listById, systemColour, titleProblem, titleTooLong } from './todos.ts';

  // New Todo (story 002), from the phone's overview, as iOS 18 Reminders' New Reminder sheet: Cancel leads, Add trails and
  // stays off until there is a title; the title focused with the keyboard up (rule 16); the first list to start with
  // (decision 004), which the person can change.
  const sheet = $derived(app.sheet?.kind === 'new-todo' ? app.sheet : null);
  const list = $derived(listById(app.board, sheet?.list));

  /** The List row's menu of lists, as a Form's menu Picker: tapping the row shows it, the chosen list ticked. */
  function picker(row: HTMLElement & { accessories?: unknown; updateComplete?: Promise<unknown> }) {
    $effect(() => {
      const chosen = sheet?.list;
      const lists = app.board.lists.map(l => ({ id: l.id, name: l.name }));
      void row.updateComplete?.then(() => {
        row.accessories = [NCCellAccessory.popUpMenu(menu({ title: '', options: ['singleSelection'], children: lists.map(l =>
          action({ title: l.name, state: l.id === chosen ? 'on' : 'off', handler: () => { if (app.sheet?.kind === 'new-todo') app.sheet.list = l.id; } })) }))];
      });
    });
  }
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); closeSheet(); } }} />

{#if sheet}
  <nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="new-todo-sheet"
    ondidDismiss={sheetGone}>
    <nc-stack>
      <nc-screen title="New Todo">
        <nc-bar-item system-item="cancel" placement="leading" data-testid="cancel" onclick={closeSheet}></nc-bar-item>
        <nc-bar-item title="Add" prominent data-testid="add" disabled={!!titleProblem(sheet.title) || undefined} onclick={addFromSheet}></nc-bar-item>
        <nc-list>
          <nc-section>
            <nc-row selectable="false">
              <span class="field">
                <AutoText value={sheet.title} placeholder="Title" singleParagraph autofocus testid="new-title" oninput={text => (sheet.title = text)} />
                {#if titleTooLong(sheet.title)}<span class="refused" role="alert">A title can have at most 500 characters.</span>{/if}
              </span>
            </nc-row>
            <nc-row selectable="false">
              <span class="field"><AutoText value={sheet.notes} placeholder="Notes" lines={3} max={8} secondary testid="new-notes" oninput={text => (sheet.notes = text)} /></span>
            </nc-row>
          </nc-section>
          <nc-section>
            <nc-row aria-label={`List, ${list?.name ?? ''}`} data-testid="new-list-picker" {@attach picker}>
              <TileLabel symbol="list.bullet" colour={list ? systemColour(list.colour) : 'systemBlue'} text="List" value={list?.name ?? ''} gap={15} />
            </nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
  </nc-sheet>
{/if}

<style>
  .field { display: grid; row-gap: 4px; width: 100%; padding-block: 11px; }
  .refused { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-system-red); }
</style>
