<script lang="ts">
  import { NCContextMenuInteraction, NCContextMenuConfiguration, menu, action } from '@neocloud/kit';
  import NoteRow from './NoteRow.svelte';
  import { count, folderName, groups, listTime, notesIn, placeTitle } from './model.ts';
  import { app, compose, firstFolder, openNote, recover, search, searching, summaryOf, togglePin, moveTo, trash, tryAgain } from './store.svelte.ts';
  import type { NoteGroup, NoteSummary } from './types.ts';

  // A place's notes, as iOS 18 Notes lists them: search on the page under the bar, Pinned first, then groups by when
  // each note was last edited, each a rounded group on the grey ground; the count closes the list. Among the deleted:
  // what happens to them, above them, and no search.
  let { top = false }: { top?: boolean } = $props();

  const place = $derived(app.place ?? 'all');
  const finding = $derived(searching());
  const list = $derived(app.failed ? [] : finding ? (app.results ?? []).map(summaryOf).filter((n): n is NoteSummary => !!n && n.deleted === null)
    : notesIn(place, app.notes));
  const now = $derived.by(() => { void app.notes; return Date.now(); });
  const sections: NoteGroup[] = $derived(finding ? (list.length ? [{ title: 'Results from All Folders', notes: list }] : []) : groups(list, now, place !== 'deleted'));
  const showFolder = $derived(place === 'all' || place === 'deleted' || finding);
  const deletable = $derived(typeof place === 'number' && place !== firstFolder()?.id);

  /** A long press on a note: Pin, Move and Delete, as its ⋯; among the deleted, Recover and Delete Now (Files'). */
  const rowMenu = (note: NoteSummary) => (row: HTMLElement & { addInteraction?: (i: unknown) => void; removeInteraction?: (i: unknown) => void }) => {
    const interaction = new NCContextMenuInteraction({
      configurationForMenuAtLocation: () => new NCContextMenuConfiguration({ actionProvider: () => {
        const current = summaryOf(note.id) ?? note;
        return current.deleted !== null ? menu({ children: [
          action({ title: 'Recover', image: 'arrow.uturn.backward', handler: () => recover(note.id) }),
          action({ title: 'Delete Now', image: 'trash', attributes: ['destructive'], handler: () => (app.alert = { kind: 'delete-forever', id: note.id }) }),
        ] }) : menu({ children: [
          action({ title: current.pinned ? 'Unpin Note' : 'Pin Note', image: current.pinned ? 'pin.slash' : 'pin', handler: () => togglePin(note.id) }),
          menu({ title: 'Move to Folder', image: 'folder', children: app.folders.map(folder => action({ title: folder.name,
            image: folder.id === current.folder ? 'checkmark' : undefined, handler: () => moveTo(note.id, folder.id) })) }),
          menu({ options: ['displayInline'] as never, children: [
            action({ title: 'Delete', image: 'trash', attributes: ['destructive'], handler: () => trash(note.id) }),
          ] }),
        ] });
      } }),
    } as never);
    row.addInteraction?.(interaction);
    return () => row.removeInteraction?.(interaction);
  };
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the bar, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" class:whole={place === 'deleted' || app.failed} {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype's grouped list keeps UIKit's whole header spacing under the search field (README: the design over the
     house look): --nc-search-after 0, against the shell's −10. -->
<nc-screen title={placeTitle(place, app.folders)} data-screen="list" data-testid="list" style="--nc-search-after: 0px">
  <!-- The first trailing item is the outermost: compose at the edge on a phone (on iPad it is top right of the note's
       panel, rule 20), ⋯ beside it. Compose is dimmed among the deleted (decision 007). -->
  {#if app.compact}
    <nc-bar-item system-item="compose" aria-label="New Note" data-testid={top ? 'compose' : undefined}
      disabled={place === 'deleted' || undefined} onclick={compose}></nc-bar-item>
  {/if}
  {#if deletable}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="list-more">
      <nc-action title="Delete Folder" symbol="trash" destructive onselect={() => (app.alert = { kind: 'delete-folder', id: place as number })}></nc-action>
    </nc-bar-item>
  {/if}
  {#if place !== 'deleted' && !app.failed}
    <nc-search placeholder="Search" text={app.query} onsearch={(event: CustomEvent<{ text: string }>) => search(event.detail.text)}></nc-search>
  {/if}

  {#if app.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Notes Didn’t Load', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: tryAgain })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Notes' })}
  {:else if !list.length}
    {#if finding}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else if place === 'deleted'}
      {@render empty({ image: 'trash', text: 'No Deleted Notes', 'secondary-text': 'Notes you delete wait here for 30 days.' })}
    {:else}
      {@render empty({ image: 'note.text', text: 'No Notes', 'secondary-text': 'Start a note with the compose button.' })}
    {/if}
  {:else}
    {#if place === 'deleted'}
      <p class="intro">Notes wait here for 30 days, then are deleted for good.</p>
    {/if}
    <nc-list>
      {#each sections as group (group.title)}
        <nc-section header={group.title}>
          {#each group.notes as note (note.id)}
            <nc-row aria-label={note.title} data-testid={'note-' + note.id} current={(!app.compact && app.note?.id === note.id) || undefined}
              onselect={() => openNote(note.id)} {@attach rowMenu(note)}>
              <NoteRow title={note.title} time={listTime(note.edited, now)} preview={note.preview} folder={showFolder ? folderName(note.folder, app.folders) : null} />
              <!-- The prototype's swipes: Pin or Unpin from the leading edge (orange), Delete from the trailing edge (a full
                   swipe deletes); among the deleted, Recover (blue) and Delete, which asks. -->
              {#if note.deleted !== null}
                <nc-action swipe="leading" title="Recover" symbol="arrow.uturn.backward" color="systemBlue" onselect={() => recover(note.id)}></nc-action>
                <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => (app.alert = { kind: 'delete-forever', id: note.id })}></nc-action>
              {:else}
                <nc-action swipe="leading" title={note.pinned ? 'Unpin' : 'Pin'} symbol={note.pinned ? 'pin.slash.fill' : 'pin.fill'} color="systemOrange"
                  onselect={() => togglePin(note.id)}></nc-action>
                <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => trash(note.id)}></nc-action>
              {/if}
            </nc-row>
          {/each}
        </nc-section>
      {/each}
    </nc-list>
    <p class="count" aria-label={count(list.length)}>{count(list.length)}</p>
  {/if}
</nc-screen>

<style>
  /* Over the list below the search field, as SwiftUI lays ContentUnavailableView over a List; with no search field
     (Recently Deleted, a list that didn't load), over the whole page between the bar and the home indicator. */
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px - 22px); }
  .centered.whole { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* Above the deleted notes, as iOS 18 Notes: a centred footnote on the ground in a 44 pt row of its own, 35 pt below the
     bar as a grouped list's first row, the first group's header 18 pt below it. */
  .intro { margin: 0; padding: 49px 36px 31px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); text-align: center; }
  /* The count closes the list, centred under the last group, as the prototype's empty section's footer. */
  .count { margin: 0; padding: 0 36px 24px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); text-align: center; }
</style>
