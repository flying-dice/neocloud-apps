<script lang="ts">
  import { allTags, app, chooseNotebook, choosePlace, countOf, locked, newNote, notesIn, openNotebook, openSheet, openToday, samePlace } from './store.svelte.ts';
  import PlaceRow from './PlaceRow.svelte';
  import type { Place } from './types.ts';

  // The places, as iOS 18 Notes' Folders: the notebooks, then the open notebook's library, then its tags. White rows in
  // rounded groups on the grey ground, each with its symbol, a count in grey and (on a phone) a chevron (STYLE-GUIDE
  // rules 10, 11). A notebook is chosen in place, with a checkmark, as Settings' inline choices (decisions/002).
  const held = $derived(locked());
  const tags = $derived(allTags());
  const current = (place: Place) => (!app.compact && samePlace(app.place, place)) || undefined;
</script>

{#snippet place(place: Place, symbol: string, title: string, count: number | null, testid: string)}
  <nc-row class="place" aria-label={count == null ? title : `${title}, ${count}`} current={current(place)} disabled={held || undefined} data-testid={testid}
    onselect={() => choosePlace(place)}>
    <PlaceRow {symbol} {title} {count} trailing={app.compact ? 'chevron' : 'none'} {held} />
  </nc-row>
{/snippet}

<nc-screen title="Notebooks" data-screen="places" data-testid="places">
  <!-- New Note outermost on a phone (rule 4); on iPad it sits top right of the note's panel (rule 20). -->
  {#if app.compact}
    <nc-bar-item system-item="compose" aria-label="New Note" data-testid="places-compose" disabled={held || undefined} onclick={() => newNote()}></nc-bar-item>
  {/if}
  <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="places-more" disabled={held || undefined}>
    <nc-action title="New Notebook" symbol="plus" onselect={() => openSheet({ kind: 'new-notebook' })}></nc-action>
  </nc-bar-item>

  {#if app.loaded && !app.failed}
    <nc-list>
      <nc-section>
        {#each app.notebooks as notebook (notebook.id)}
          {@const chosen = notebook.id === app.notebook}
          <nc-row class="place" aria-label={`${notebook.name}, ${countOf(notebook.id)}`} aria-selected={chosen ? 'true' : 'false'} disabled={held || undefined}
            data-testid={'notebook-' + notebook.id} onselect={() => chooseNotebook(notebook.id)}>
            <PlaceRow symbol="book" title={notebook.name} count={countOf(notebook.id)} trailing="check" checked={chosen} {held} />
            {#if app.notebooks.length > 1}
              <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => (app.asking = { kind: 'delete-notebook', id: notebook.id })}></nc-action>
            {/if}
          </nc-row>
        {/each}
      </nc-section>
      <nc-section header={openNotebook()?.name ?? ''}>
        {@render place({ kind: 'all' }, 'note.text', 'All Notes', app.notes.length, 'place-all')}
        <!-- Today's note: one step, opened among All Notes (stories/009). -->
        <nc-row class="place" aria-label="Today" disabled={held || undefined} data-testid="place-today" onselect={() => openToday()}>
          <PlaceRow symbol="calendar" title="Today" trailing={app.compact ? 'chevron' : 'none'} {held} />
        </nc-row>
        {@render place({ kind: 'bookmarked' }, 'bookmark.fill', 'Bookmarked', notesIn({ kind: 'bookmarked' }).length, 'place-bookmarked')}
        {@render place({ kind: 'graph' }, 'map', 'Graph', null, 'place-graph')}
      </nc-section>
      {#if tags.length}
        <nc-section header="Tags">
          {#each tags as item (item.tag)}
            {@render place({ kind: 'tag', tag: item.tag }, 'number', item.tag, item.count, 'place-tag-' + item.tag)}
          {/each}
        </nc-section>
      {/if}
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* Under the name, as the prototype's rows (and UIKit's) start their separator at the text: the kit measures that for
     its own row content, but a row of the app's own content gets the row's margin. The name starts 40 pt in (PlaceRow:
     a 24 pt symbol column and 16 pt). */
  nc-row.place::part(separator) { inset-inline-start: calc(var(--nc-m-list-inset-grouped-inset) + 40px); }
</style>
