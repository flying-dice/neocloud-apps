<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import EmptyState from './EmptyState.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Toolbar from 'framework7-svelte/components/toolbar.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import {
    app, canDeleteFolder, choose, folderName, foldersShown, groups, newNote, openAlert, openRowMenu, placeTitle, refresh,
    search, searching, toggleFolders, visible,
  } from './notes.svelte.js';
  import { LIMIT, rowTime } from './note.js';
  import { collectionTitle } from './collection.js';
  import { centredTitle } from './elements.js';
  import NoteGroups from './components/organisms/NoteGroups.svelte';

  let deleted = $derived(app.loc.kind === 'deleted');
  let crossFolder = $derived(app.loc.kind === 'all' || searching());
  let shownNotes = $derived(visible());
  // Framework7's Searchbar names its field by the placeholder: name it for what it does, and keep it in step with a
  // search the app clears (choosing a folder).
  const searchField = field => {
    const input = field.querySelector('input');
    input.setAttribute('aria-label', 'Search notes');
    $effect(() => { if (input.value !== app.query) input.value = app.query; });
  };
</script>

{#snippet showFolders()}
  <Link iconOnly id="folders-open" aria-label="Show Folders" aria-controls="folders" aria-expanded={foldersShown()}
    data-testid="notes-folders-open" tabindex="0" onClick={toggleFolders}><Icon aria-hidden="true" f7={app.wide ? 'sidebar_left' : 'chevron_left'} /></Link>
{/snippet}
{#snippet deleteFolder()}
  <Link iconOnly aria-label="Delete folder" data-testid="notes-delete-folder" tabindex="0"
    onClick={() => openAlert('deleteFolder', app.loc.id)}><Icon aria-hidden="true" f7="trash" /></Link>
{/snippet}

{#snippet collapsed()}<span aria-hidden="true">{placeTitle()}</span>{/snippet}
{#snippet heading()}
  <h1 id="list-title" class="notes-heading" tabindex="-1">{placeTitle()}</h1>
{/snippet}
{#snippet noteCount()}
  <span class={app.wide ? 'notes-count' : 'nc-count notes-total'} data-testid="notes-count">{shownNotes.length} Note{shownNotes.length === 1 ? '' : 's'}</span>
{/snippet}
{#snippet compose()}
  <Link iconOnly aria-label="New Note" data-testid="notes-compose" tabindex="0" onClick={() => newNote()}>
    <Icon aria-hidden="true" f7="square_pencil" />
  </Link>
{/snippet}
{#snippet searchBar()}
  <CollectionSearch {@attach restoreSearch} f7Slot="default"
    placeholder="Search all notes" autocapitalize="none" autocorrect="off" value={app.query}
    data-testid="notes-search" class="notes-search" {@attach searchField}
    onSearchbarSearch={(_, query) => search(query)} onSearchbarClear={() => search('')} />
{/snippet}

<!-- Framework7's View keeps only its own props: the column around it carries the pane's name, test id and inertness. -->
<section id="notes" class="notes-list-view" data-testid="notes-list" aria-labelledby="list-title"
  inert={(!app.docked && app.foldersOpen) || (!app.wide && app.pane === 'note')}
  {@attach centredTitle(() => [placeTitle(), app.wide, app.docked, app.loadFailed, canDeleteFolder()])}>
  <View>
    <Page class="nc-collection" pageContent={false} withNavbarLarge={!app.wide}>
      <!-- Each bar button is drawn only while it applies: Framework7 draws an empty side of the bar as a blank glass
           button. -->
      <Navbar large={!app.wide} title={app.wide ? heading : collapsed} titleLarge={app.wide ? undefined : heading}
        {@attach app.wide ? undefined : collectionTitle}
        left={app.docked || app.loadFailed ? undefined : showFolders} right={!app.loadFailed && canDeleteFolder() ? deleteFolder : undefined} />
      {#if !app.loadFailed && !app.loading && (app.wide || !deleted)}
        {#if app.wide}
          <Toolbar bottom class="notes-list-foot" data-testid="notes-toolbar">
            {@render noteCount()}
            <span class="notes-spacer"></span>
            {#if !deleted}{@render compose()}{/if}
          </Toolbar>
        {:else}
          <CollectionToolbar search={searchBar} data-testid="notes-toolbar">{@render compose()}</CollectionToolbar>
        {/if}
      {/if}
      <PageContent class="notes-list-content" data-testid="notes-scroll">
        {#if app.wide}
          {#if !deleted && !app.loadFailed}{@render searchBar()}{/if}
        {/if}
        {#if app.loadFailed}
          <EmptyState glyph="exclamationmark_triangle" title="Notes Didn’t Load" role="alert" data-testid="notes-load-failed"
            message="Notes couldn’t be reached. Check your connection, then try again."
            actionLabel="Try Again" actionTestId="notes-retry" onAction={() => refresh()} />
        {:else if app.loading}
          <!-- A date group of rows while the notes are on their way (Framework7's skeleton text), so nothing moves when
               they land. -->
          <div aria-busy="true" data-testid="notes-loading">
            <p class="notes-visually-hidden" role="status">Loading notes</p>
            <div class="skeleton-text skeleton-effect-wave" aria-hidden="true">
              <BlockTitle>Today</BlockTitle>
              <List mediaList strong inset dividers class="notes-rows">
                {#each { length: 3 } as _, index (index)}
                  <ListItem title="A note's title" subtitle="The first words of the note" text="00:00 · Folder" />
                {/each}
              </List>
            </div>
          </div>
        {:else if shownNotes.length}
          {#if searching()}<BlockFooter class="notes-results">Results from all folders</BlockFooter>{/if}
          <NoteGroups groups={groups()} wide={app.wide} selected={app.selected} {deleted}
            folderName={crossFolder ? folderName : undefined} formatTime={rowTime} onChoose={choose} onMenu={openRowMenu} />
          {#if deleted}<BlockFooter>Deleted notes are removed after {LIMIT.keepDays} days.</BlockFooter>{/if}
        {:else if searching()}
          <EmptyState glyph="search" title="No Results"
            message={'No note says “' + app.query + '”.'} />
        {:else if deleted}
          <EmptyState glyph="trash" title="No Deleted Notes"
            message={'Notes you delete are kept here for ' + LIMIT.keepDays + ' days.'} />
        {:else}
          <EmptyState glyph="doc_plaintext" title="No Notes"
            message="Notes you write appear here." />
        {/if}
        {#if !app.wide && !app.loadFailed && !app.loading}{@render noteCount()}{/if}
      </PageContent>
    </Page>
  </View>
</section>
