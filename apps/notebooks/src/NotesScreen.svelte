<script lang="ts">
  import NoteRow from './NoteRow.svelte';
  import * as rules from './rules.ts';
  import { app, load, locked, newNote, now, open, openSheet, openToday, placeTitle, search, sections, toggleBookmark } from './store.svelte.ts';
  import type { Note } from './types.ts';

  // A place's notes, as iOS 18 Notes lists a folder's: search on the page under the bar, Bookmarked first (as Notes'
  // Pinned, STYLE-GUIDE rule 12), then the notes grouped by when they changed. Searching, the whole notebook: the notes
  // whose titles match, then those whose text does.
  const place = $derived(app.place ?? { kind: 'all' as const });
  const held = $derived(locked());
  const searching = $derived(!!app.query.trim());
  const hits = $derived(searching ? search(app.query) : []);
  const top = $derived(hits.filter(hit => hit.titleMatch));
  const rest = $derived(hits.filter(hit => !hit.titleMatch));
  const groups = $derived(searching ? [] : sections(place));
  const today = $derived(now());
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" class:failed={app.failed} {...attributes}></nc-content-unavailable-view>
{/snippet}

{#snippet row(note: Note, line: string)}
  <nc-row aria-label={note.title} current={(!app.compact && app.selected === note.id) || undefined} disabled={held || undefined}
    data-testid={'note-' + note.id} onselect={() => open(note.id)}>
    <NoteRow title={note.title} time={rules.time(new Date(note.updated), today)} {line} {held} />
    <nc-action swipe="leading" title={note.bookmarked ? 'Remove Bookmark' : 'Bookmark'} symbol="bookmark.fill" color="systemOrange"
      onselect={() => toggleBookmark(note.id)}></nc-action>
    <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => (app.asking = { kind: 'delete-note', id: note.id })}></nc-action>
  </nc-row>
{/snippet}

<!-- The prototype's list starts lower under the search field than the shell puts it (README: the design over the house look). -->
<nc-screen title={placeTitle(place)} data-screen="notes" data-testid="notes" style="--nc-search-after: 0px">
  <!-- New Note outermost on a phone (rule 4); on iPad top right of the note's panel (rule 20). ⋯ beside it. -->
  {#if app.compact}
    <nc-bar-item system-item="compose" aria-label="New Note" data-testid="compose" disabled={held || undefined} onclick={() => newNote()}></nc-bar-item>
  {/if}
  <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="list-more" disabled={held || undefined}>
    <nc-action title="Go to Note…" symbol="arrow.right.circle" onselect={() => openSheet({ kind: 'goto', query: '' })}></nc-action>
    <nc-action title="Today’s Note" symbol="calendar" onselect={() => openToday()}></nc-action>
  </nc-bar-item>
  <!-- The keyboard's Search key puts the keyboard away, the results staying, as iOS 18 Notes' does. -->
  {#if !app.failed}
    <nc-search placeholder="Search" text={app.query} disabled={held || undefined}
      onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}
      onsearchButtonClicked={(event: Event) => (event.currentTarget as HTMLElement & { resignFirstResponder(): boolean }).resignFirstResponder()}></nc-search>
  {/if}

  {#if app.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Notes Didn’t Load', 'secondary-text': 'VOS didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: () => load() })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Notes' })}
  {:else if searching}
    {#if hits.length}
      <nc-list>
        {#if top.length}
          <nc-section header="Top Hits">{#each top as hit (hit.note.id)}{@render row(hit.note, hit.line)}{/each}</nc-section>
        {/if}
        {#if rest.length}
          <nc-section header="Notes">{#each rest as hit (hit.note.id)}{@render row(hit.note, hit.line)}{/each}</nc-section>
        {/if}
      </nc-list>
    {:else}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {/if}
  {:else if groups.length}
    <nc-list>
      {#each groups as group (group.title)}
        <nc-section header={group.title}>{#each group.notes as note (note.id)}{@render row(note, rules.excerpt(note.body))}{/each}</nc-section>
      {/each}
    </nc-list>
  {:else if place.kind === 'bookmarked'}
    {@render empty({ image: 'bookmark.fill', text: 'No Bookmarks', 'secondary-text': 'Bookmark a note to keep it at the top.' })}
  {:else}
    {@render empty({ image: 'note.text', text: 'No Notes',
      'secondary-text': 'A note is a page of Markdown you can link to others with [[Title]] and gather with #tags. Tap the compose button to write one.' })}
  {/if}
</nc-screen>

<style>
  /* Centred between the search field and the home indicator, as the prototype's overlay sits (measured: 490 pt down an
     iPhone 16 Pro). */
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 79px); }
  .centered.failed { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
