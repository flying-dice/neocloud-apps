<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Toolbar from 'framework7-svelte/components/toolbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { collectionTitle } from './collection.js';
  import { listTint, smart } from './board.js';
  import { app, goBack, newList, rows, selectScope } from './todos.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);
</script>

{#snippet createList()}
  <Link iconOnly class="td-bar-icon" role="button" aria-label="New List" data-testid="todos-new-list" onclick={newList}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet back()}
  <Link class="td-bar-icon td-label-tint" role="button" aria-label="Back" id="todos-library-back" data-testid="todos-library-back" onclick={goBack}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}<h2 id="lists-title" class="td-bar-title" tabindex="-1">Lists</h2>{/snippet}
<!-- As on the board: Framework7 fades the two labels, and only the heading names the pane to VoiceOver. -->
{#snippet collapsed()}<span aria-hidden="true">Lists</span>{/snippet}

<!-- Lists: docked from 900, an overlay from 700 to 899, its own screen below (decision 007). The smart lists are tiles
     two to a row; My Lists are rows with the list's glyph in its colour and its count. -->
<nav id="todos-lists" class="td-pane td-lists" aria-labelledby="lists-title" data-testid="todos-library"
  inert={!app.wide && app.pane !== 'lists'}>
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} class="nc-centered" left={drawer ? back : undefined} right={drawer ? createList : undefined} large={app.compact}
      title={app.compact ? collapsed : heading} titleLarge={app.compact ? heading : undefined}
      {@attach app.compact ? collectionTitle : undefined} />
    {#if !app.wide && !drawer}
      <CollectionToolbar>{@render createList()}</CollectionToolbar>
    {/if}
    <PageContent>
      <List class="td-smart" noChevron>
        {#each smart as view (view.key)}
          {@const key = view.key}
          <ListItem link="#" title={view.name} selected={app.scope === key} {@attach linkClick(() => selectScope(key))}
            {@attach itemLink({ role: 'button', 'aria-current': String(app.scope === key), 'aria-label': view.name,
              'aria-describedby': 'count-' + key, 'data-scope': key })}>
            {#snippet media()}<Icon f7={view.symbol} style="color: {view.tint}" aria-hidden="true" />{/snippet}
            {#snippet after()}
              {#if app.received || app.failure}
                <span id={'count-' + key}>{rows(key).length}</span>
              {:else}
                <span class="skeleton-text skeleton-effect-wave" aria-hidden="true">0</span>
              {/if}
            {/snippet}
          </ListItem>
        {/each}
      </List>
      <section aria-labelledby="my-lists-title">
        <BlockTitle class="td-section-title"><h3 id="my-lists-title" class="td-heading">My Lists</h3></BlockTitle>
        {#if !app.received && !app.failure}
          <!-- While the board is on its way: three of My Lists as Framework7 skeletons in the real rows' boxes -->
          <List menuList class="td-my-lists skeleton-text skeleton-effect-wave" aria-hidden="true" data-testid="todos-lists-loading">
            {#each ['Personal', 'Work', 'Home'] as name (name)}
              <ListItem title={name} data-testid="todos-lists-loading-row">
                {#snippet media()}<span class="skeleton-block td-skeleton-glyph"></span>{/snippet}
              </ListItem>
            {/each}
          </List>
        {:else}
          <List menuList class="td-my-lists">
            {#each app.board.lists as list (list.id)}
              {@const key = String(list.id)}
              <ListItem link="#" title={list.name} after={String(rows(key).length)} selected={app.scope === key}
                {@attach linkClick(() => selectScope(key))}
                {@attach itemLink({ role: 'button', 'aria-current': String(app.scope === key), 'data-scope': key })}>
                {#snippet media()}<Icon f7="list_bullet" style="color: {listTint(list.colour)}" aria-hidden="true" />{/snippet}
              </ListItem>
            {/each}
          </List>
        {/if}
      </section>
    </PageContent>
    {#if app.wide}
      <!-- After the lists, so focus and reading order match the screen (the toolbar's offset is set in style.css) -->
      <Toolbar bottom class="td-foot">
        <Link class="td-new-list" role="button" data-testid="todos-new-list" onclick={newList}>
          <Icon f7="plus_circle" aria-hidden="true" /><span>New List</span>
        </Link>
      </Toolbar>
    {/if}
  </Page>
</nav>
