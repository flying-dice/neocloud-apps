<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { collectionTitle } from './collection.js';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import CollectionSearch from './CollectionSearch.svelte';
  import NotebookResults from './components/organisms/NotebookResults.svelte';
  import { searchField } from './attachments.js';
  import { metadata, notebook, searchExcerpt, state, timestamp } from './workspace.svelte.js';
  let { notes, title } = $props();

  const query = $derived(state.search.trim());
  const notebookName = $derived(notebook()?.name ?? 'Notebook');
  const entries = $derived(notes.map(note => ({
    note, tags: metadata(note.body).tags, excerpt: searchExcerpt(note, query), time: timestamp(note.updated),
  })));
  const searchShown = $derived(state.ready && (state.compact || state.searchVisible || query));
</script>

{#snippet searchBar()}
  <CollectionSearch id="search" clearButton={false}
    placeholder="Search notes" autocomplete="off" value={state.search} onInput={event => { state.search = event.target.value; }}
    {@attach searchField({ label: 'Find a note', maxLength: 200 })} />
{/snippet}

{#snippet toggle()}
  <Link id="sidebar-toggle" role="button" data-action="sidebar" aria-label="Library" aria-controls="library"
    aria-expanded={String(state.libraryOpen)} data-testid="sidebar-toggle">
    <Icon f7="sidebar_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet compactBack()}
  <Link id="sidebar-toggle-compact" role="button" data-action="sidebar" aria-label="Library" aria-controls="library"
    aria-expanded={String(state.libraryOpen)} data-testid="sidebar-toggle-compact">
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="list-title" class="nb-bar-title" tabindex="-1" data-testid="notes-list-title">{title}</h2>{/snippet}
{#snippet compose()}
  <Link role="button" data-action="compose" aria-label="New Note" data-testid="new-note">
    <Icon f7="square_pencil" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet actions()}
  {#if !state.compact}{@render compose()}{/if}
  {#if !state.wide}
    <!-- From 900 up the iPad card's list bar has only New Note: these actions are in the Notebooks pane's More. -->
    <Link role="button" data-action="list-menu" aria-label="Notes actions" aria-haspopup="menu" data-testid="list-actions">
      <Icon f7="ellipsis_circle" aria-hidden="true" />
    </Link>
  {/if}
{/snippet}

<section class="nb-pane nb-list" aria-labelledby="list-title" data-testid="notes-pane" inert={state.libraryOpen}>
  <Page pageContent={false} withNavbarLarge={state.compact}>
    <!-- From 700 to 899 the list's column is too narrow for its title beside the bar's items: the title is the
         column's large title under the bar, as the Library's is. -->
    <Navbar outline={false} left={state.compact ? compactBack : state.wide ? undefined : toggle}
      large={state.compact} title={state.compact ? title : state.wide ? barTitle : undefined}
      titleLarge={state.compact ? barTitle : undefined} {@attach state.compact ? collectionTitle : undefined}
      right={state.ready ? actions : undefined} />
    {#if state.ready && state.compact}
      <CollectionToolbar search={searchBar}>{@render compose()}</CollectionToolbar>
    {/if}
    <PageContent id="note-list" class="nb-fill">
      {#if !state.compact && !state.wide}
        <h2 id="list-title" class="page-title" tabindex="-1" data-testid="notes-list-title">{title}</h2>
      {/if}
      <!-- On the iPad card the count sits under the list's title and there is no search field: from 700 up search
           opens from Find a note. -->
      {#if state.ready}
        <p class="nc-count">{notes.length} {notes.length === 1 ? 'note' : 'notes'}{query ? ' in “' + notebookName + '”' : ''}</p>
      {/if}
      {#if !state.compact && searchShown}<div class="nc-search-inset">{@render searchBar()}</div>{/if}
      <NotebookResults {entries} {query} {notebookName} ready={state.ready} error={state.error}
        hasNotes={state.notes.length > 0} filter={state.filter} compact={state.compact} selectedId={state.note} />
    </PageContent>
  </Page>
</section>
