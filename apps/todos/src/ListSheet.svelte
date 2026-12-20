<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import { colourVar } from './colour.ts';
  import { app, canSaveList, closeSheet, listSheetProblem, saveList, sheetGone } from './store.svelte.ts';
  import { COLOURS, colourName, systemColour } from './todos.ts';

  // New List (story 007) and List Info (story 015), as iOS 18 Reminders' New List: the list's tile in its colour (the
  // same shape as its row in Lists, larger, as the kit's header card), its name (focused when new; rule 16) with one red
  // sentence under it when refused (decision 010), and the seven colours in one row. Done stays off until there is a
  // name that can be kept. The swatch row is app-local (README: proposed for the kit).
  const sheet = $derived(app.sheet?.kind === 'list' ? app.sheet : null);
  const problem = $derived(listSheetProblem());

  function nameField(field: HTMLElement & { text?: string; inputElement?: HTMLInputElement | null; updateComplete?: Promise<unknown> }) {
    field.text = sheet?.name ?? '';
    void field.updateComplete?.then(() => field.inputElement?.setAttribute('aria-label', 'List Name'));
    const changed = (event: Event) => { if (app.sheet?.kind === 'list') app.sheet.name = (event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? ''; };
    const returned = () => void saveList();
    field.addEventListener('editingChanged', changed);
    field.addEventListener('primaryActionTriggered', returned);
    return () => { field.removeEventListener('editingChanged', changed); field.removeEventListener('primaryActionTriggered', returned); };
  }
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); closeSheet(); } }} />

{#if sheet}
  <nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="list-sheet"
    ondidDismiss={sheetGone}>
    <nc-stack>
      <nc-screen title={sheet.id === null ? 'New List' : 'List Info'}>
        <nc-bar-item system-item="cancel" placement="leading" data-testid="cancel" onclick={closeSheet}></nc-bar-item>
        <nc-bar-item system-item="done" prominent data-testid="save-list" disabled={!canSaveList() || undefined} onclick={() => void saveList()}></nc-bar-item>
        <nc-list>
          <nc-section>
            <nc-row selectable="false">
              <span class="card">
                <img src={iconTile('list.bullet', systemColour(sheet.colour), 58)} alt="" width="58" height="58" />
                <!-- svelte-ignore a11y_autofocus -->
                <nc-text-field class="name" border-style="none" placeholder="List Name" text-alignment="center" return-key-type="done" font="title3.emphasized"
                  text-color={systemColour(sheet.colour)} autofocus={sheet.id === null || undefined} data-testid="list-name"
                  {@attach nameField}></nc-text-field>
                {#if problem}<span class="refused" role="alert">{problem}</span>{/if}
              </span>
            </nc-row>
          </nc-section>
          <nc-section>
            <!-- The seven colours in one row (story 007), 44 pt each, the chosen one ringed. -->
            <nc-row selectable="false">
              <span class="swatches" role="radiogroup" aria-label="Colour">
                {#each COLOURS as colour (colour)}
                  <button class="swatch" class:chosen={sheet.colour === colour} role="radio" aria-checked={sheet.colour === colour}
                    aria-label={colourName(colour)} data-testid={'colour-' + colour} style:--swatch={colourVar(systemColour(colour))}
                    onclick={() => { if (app.sheet?.kind === 'list') app.sheet.colour = colour; }}><span></span></button>
                {/each}
              </span>
            </nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
  </nc-sheet>
{/if}

<style>
  /* Measured on the prototype: the 58 pt tile 19 pt below the row's top, the name's field 12 pt under it (12 pt of padding
     round title-3 bold text, on the tertiary fill, 12 pt corners), the refusal 12 pt under that. */
  .card { display: grid; justify-items: center; row-gap: 12px; width: 100%; padding-block: 8px; }
  .card img { display: block; margin-top: 11px; }
  .name { box-sizing: border-box; width: 100%; min-height: 49.67px; padding-block: 12px; border-radius: 12px; background: var(--nc-color-tertiary-system-fill); }
  .card:not(:has(.refused)) { padding-bottom: 19px; }
  .refused { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-system-red); text-align: center; margin-bottom: 11px; }
  .swatches { display: grid; grid-template-columns: repeat(7, 1fr); width: calc(100% + 16px); margin-inline: -8px; padding-block: 4px; }
  .swatch { all: unset; justify-self: center; display: grid; place-items: center; width: 44px; height: 44px; cursor: default; }
  /* A 32 pt disc; the chosen one ringed 3 pt wide in the secondary label colour, 1.5 pt clear of it (the prototype's stroke). */
  .swatch span { width: 32px; height: 32px; border-radius: 50%; background: var(--swatch); }
  .swatch.chosen span { outline: 3px solid var(--nc-color-secondary-label); outline-offset: 1.5px; }
  .swatch:focus-visible span { outline: 2px solid var(--nc-tint); outline-offset: 5px; }
</style>
