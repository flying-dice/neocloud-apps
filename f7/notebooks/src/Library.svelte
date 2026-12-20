<script>
  import { MediaQuery } from 'svelte/reactivity';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { collectionTitle } from './collection.js';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink } from './attachments.js';
  import { metadata, notebook, state } from './workspace.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!state.compact && !state.wide && tall.current);

  let active = $derived(notebook());
  let tags = $derived.by(() => {
    const counts = new Map();
    for (const note of state.notes) {
      for (const tag of metadata(note.body).tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  });
  let bookmarks = $derived(state.notes.filter(note => note.bookmarked).length);
  let notesCaption = $derived(`${state.notes.length} ${state.notes.length === 1 ? 'note' : 'notes'}`);
</script>

{#snippet back()}
  <Link id="library-back" role="button" data-action="sidebar" aria-label="Back to notes" data-testid="library-back">
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="library-title" class="nb-bar-title" tabindex="-1">Notebooks</h2>{/snippet}
{#snippet more()}
  <Link role="button" data-action="library-menu" aria-label="More" aria-haspopup="menu" data-testid="library-actions">
    <Icon f7="ellipsis_circle" aria-hidden="true" />
  </Link>
{/snippet}

{#snippet row(title, glyph, action, value, count)}
  {@const selected = !state.compact && action === 'filter' && value === state.filter}
  <ListItem link="#" {title} {selected} after={count === undefined ? undefined : String(count)} data-action={action}
    data-value={value} {@attach itemLink({ 'aria-current': String(selected), 'aria-label': title })}>
    {#snippet media()}<Icon f7={glyph} aria-hidden="true" />{/snippet}
  </ListItem>
{/snippet}

<!-- From 900 up the iPad card: Notebooks in the bar with More. From 700 the overlay's Back, over the prototype's large
     title; the phone's Library has only the large title. -->
<aside class="nb-pane nb-library" aria-labelledby="library-title" data-testid="library-pane">
  <Page pageContent={false} withNavbarLarge={!state.wide}>
    <Navbar outline={false} large={!state.wide} left={drawer ? back : undefined}
      title={state.wide ? barTitle : 'Notebooks'}
      {@attach !state.wide ? collectionTitle : undefined} titleLarge={!state.wide ? barTitle : undefined}
      right={state.wide && state.ready ? more : undefined} />
    <PageContent id="library">
      {#if !state.ready && state.error}
        {#if state.compact}
          <EmptyState data-testid="empty-state" heading="h3" glyph="exclamationmark_triangle" title="Notebook Didn’t Load" message={state.error} actionName="reload" actionLabel="Try Again" />
        {/if}
      {:else if state.ready}
        {#if !state.wide}<BlockTitle><h3 class="nb-heading">Notebook</h3></BlockTitle>{/if}
        <List inset strong noChevron class="nb-picker">
          <ListItem link="#" title={active?.name ?? 'Choose Notebook'} footer={state.wide ? undefined : notesCaption}
            data-action="notebook-menu" {@attach itemLink({ 'data-testid': 'notebook-actions', role: 'button',
              'aria-label': active?.name ?? 'Choose Notebook', 'aria-haspopup': 'menu' })}>
            {#snippet media()}<span class="nb-tile" data-tone="tint"><Icon f7="book_fill" aria-hidden="true" /></span>{/snippet}
            {#snippet after()}<Icon f7="chevron_up_chevron_down" size={16} aria-hidden="true" />{/snippet}
          </ListItem>
        </List>
        {#if !state.wide}<BlockTitle><h3 class="nb-heading">Library</h3></BlockTitle>{/if}
        <List menuList={!state.compact} dividers={state.compact} class="nb-sidebar">
          {@render row('All Notes', 'doc_text', 'filter', '', state.notes.length)}
          {#if !state.wide}{@render row('Today’s Note', 'calendar', 'today')}{/if}
          {@render row('Bookmarked', 'bookmark', 'filter', 'bookmarks', bookmarks)}
          {@render row('Graph', 'flowchart', 'filter', 'graph')}
        </List>
        {#if tags.length}
          <BlockTitle><h3 class="nb-heading" class:nb-caps={state.wide}>Tags</h3></BlockTitle>
          <List menuList={!state.compact} dividers={state.compact} class="nb-sidebar">
            {#each tags as [tag, count] (tag)}
              {@render row(tag, 'number', 'filter', '#' + tag, count)}
            {/each}
          </List>
        {/if}
      {/if}
    </PageContent>
  </Page>
</aside>
