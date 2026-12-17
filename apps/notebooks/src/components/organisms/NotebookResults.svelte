<script>
  import List from 'framework7-svelte/components/list.svelte';
  import NotebookEntry from '../molecules/NotebookEntry.svelte';
  import EmptyState from '../../EmptyState.svelte';

  let { entries, compact, selectedId, ready, error, query, notebookName, hasNotes, filter } = $props();
</script>

{#if entries.length}
  <List mediaList inset={compact} strong={compact} dividers={compact} menuList={!compact} noChevron={!compact} class="nb-notes nc-records" data-testid="notebook-results">
    {#each entries as entry (entry.note.id)}
      <NotebookEntry {...entry} selected={!compact && entry.note.id === selectedId} />
    {/each}
  </List>
{:else if !ready && error}
  <EmptyState data-testid="empty-state" heading="h3" glyph="exclamationmark_triangle" title="Notebook Didn’t Load" message={error} actionName="reload" actionTestId="retry-notebook" actionLabel="Try Again" />
{:else if ready && query}
  <EmptyState data-testid="empty-state" heading="h3" glyph="search" title="Nothing Found" message={'No note in “' + notebookName + '” has “' + query + '” in it.'} />
{:else if ready && hasNotes}
  <EmptyState data-testid="empty-state" heading="h3" glyph={filter === 'bookmarks' ? 'bookmark' : 'number'} title="No Notes Here"
    message={filter === 'bookmarks' ? 'Bookmark a note to keep it at the top.' : 'No note carries this tag.'} />
{:else if ready}
  <EmptyState data-testid="empty-state" heading="h3" glyph="doc_text" title="No Notes" message="A note is Markdown. Link notes with [[double brackets]] and tag them with #tags." />
{/if}
