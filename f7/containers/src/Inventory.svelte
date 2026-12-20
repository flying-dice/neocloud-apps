<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { collectionTitle } from './collection.js';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, searchField } from './attachments.js';
  import {
    app, can, dockerPlace, lifecycle, open, places, refresh, search, sectionLabel, setPrimaryOpen, showsContainers, summary, toggle, visible,
  } from './containers.svelte.js';
  import { editRecipe, openRecipe, recipes, reloadRecipes } from './recipes.svelte.js';
  import { openCreate } from './docker-sheets.svelte.js';
  import ContainerRows from './components/molecules/ContainerRows.svelte';
  import { placeholderRecords } from './container.js';

  let rows = $derived(visible());
  let recipeQuery = $state('');
  const recipeTerm = $derived(recipeQuery.trim().toLowerCase());
  const matchingRecipes = $derived(recipes.list?.filter(recipe => recipe.name.toLowerCase().includes(recipeTerm)) ?? []);
  let place = $derived(places.find(option => option.key === app.section));
  // Beside another pane the rows carry their run switch; on the phone the state pill and a chevron.
  let switches = $derived(lifecycle() && !app.compact);
  // One status outside the busy regions, so a slow answer is still announced (a busy region may hold its live updates).
  let loadingStatus = $derived(
    showsContainers() ? (!app.rows && app.status?.kind === 'loading' ? app.status.title : '')
      : app.section === 'recipes' ? (!recipes.list && !recipes.failed ? recipes.status : '')
        : can(app.section) && !app.resources && !app.resourcesError ? 'Loading ' + place.label : '');
</script>

{#snippet searchBar()}
  <!-- Typing and the clear control both reach onInput: Framework7's Input module clears the field with an input
       and a change event. -->
  <CollectionSearch {@attach restoreSearch} placeholder="Find a container" autocomplete="off"
    value={app.query} data-testid="container-search" onInput={event => search(event.target.value)}
    {@attach searchField({ label: 'Find a container', maxLength: 200 })} />
{/snippet}

{#snippet recipeSearch()}
  <CollectionSearch {@attach restoreSearch} placeholder="Search recipes" autocomplete="off"
    value={recipeQuery} data-testid="recipe-search" onInput={event => { recipeQuery = event.target.value; }}
    {@attach searchField({ label: 'Search recipes', maxLength: 200 })} />
{/snippet}

{#snippet add()}
  {#if app.section === 'recipes'}
    <Link id="new-recipe" role="button" class="ct-add" aria-label="New recipe" data-testid="new-recipe"
      onClick={event => openRecipe(null, event.currentTarget)}>
      <Icon f7="plus" aria-hidden="true" />
    </Link>
  {:else if showsContainers() && app.rows && can('create')}
    <Link id="new-container" role="button" class="ct-add" aria-label="New Container" data-testid="new-container"
      onClick={event => openCreate(event.currentTarget)}>
      <Icon f7="plus" aria-hidden="true" />
    </Link>
  {/if}
{/snippet}
{#snippet barTitle()}<h1 id="inventory-title" class="ct-heading" tabindex="-1">{showsContainers() ? 'Containers' : place.label}</h1>{/snippet}

<!-- While a list loads: its caption and rows as placeholders in the real rows' boxes (a tile, a title and a footnote); the
     pane's one status, outside the busy region, says what is loading. -->
{#snippet placeholderRows()}
  <p class="ct-caption skeleton-text" aria-hidden="true">4 items</p>
  <List mediaList inset strong dividers class="ct-rows nc-records skeleton-text" aria-hidden="true">
    {#each [0, 1, 2, 3] as index (index)}
      <ListItem title="Placeholder name" footer="Placeholder" data-testid="skeleton-row">
        {#snippet media()}<span class="ct-tile skeleton-block" class:ct-tile--recipe={app.section === 'recipes'}></span>{/snippet}
      </ListItem>
    {/each}
  </List>
{/snippet}

{#snippet phoneNavigation()}
  <Link iconOnly id="sidebar-toggle" role="button" aria-controls="sidebar" aria-expanded={String(app.primaryOpen)}
    aria-label="Open sidebar" data-testid="sidebar-toggle" onClick={() => setPrimaryOpen(true)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}

<!-- The card's list: the window's name in the bar (large on the phone, with New Container), the place under it with the
     sidebar button and, beside the sidebar, New Container at its end; then Find a container, the count and the rows on
     one island. -->
<section id="inventory" class="ct-pane ct-list" aria-labelledby="inventory-title" data-testid="inventory" inert={app.primaryOpen}>
  <Page pageContent={false} withNavbarLarge={app.compact}>
    {@const canAdd = app.section === 'recipes' || (showsContainers() && app.rows && can('create'))}
    <Navbar outline={false} large={app.compact} title={app.compact ? (showsContainers() ? 'Containers' : place.label) : barTitle}
      {@attach app.compact ? collectionTitle : undefined}
      left={app.compact ? phoneNavigation : undefined} titleLarge={app.compact ? barTitle : undefined} />
    {#if app.compact && (canAdd || (showsContainers() && (app.rows || app.status?.kind === 'loading')))}
      <CollectionToolbar>
        {#if showsContainers()}
          <div class="ct-search" inert={!app.rows} aria-hidden={!app.rows}>
            {#if app.rows}{@render searchBar()}{:else}<CollectionSearch placeholder="Find a container" />{/if}
          </div>
        {:else if app.section === 'recipes'}
          {@render recipeSearch()}
        {/if}
        {@render add()}
      </CollectionToolbar>
    {/if}
    <PageContent class="ct-fill">
      <div class="ct-place-bar">
        {#if app.compact}
          <span class="ct-place" data-testid="section-label">{sectionLabel()}</span>
        {:else if app.wide}
          <span class="ct-place"><Icon f7="sidebar_left" aria-hidden="true" /><span data-testid="section-label">{sectionLabel()}</span></span>
        {:else}
          <Link id="sidebar-toggle" class="ct-place" role="button" aria-controls="sidebar" aria-expanded={String(app.primaryOpen)}
            aria-label={sectionLabel() + ', open sidebar'} data-testid="sidebar-toggle" onClick={() => setPrimaryOpen(true)}>
            <Icon f7="sidebar_left" aria-hidden="true" /><span>{sectionLabel()}</span>
          </Link>
        {/if}
        {#if app.compact && app.health}
          <span class="ct-footnote" data-testid="docker-place">
            <Icon f7="desktopcomputer" size={15} aria-hidden="true" /><span>{dockerPlace()}</span>
          </span>
        {:else if !app.compact}
          {@render add()}
        {/if}
      </div>

      {#if showsContainers()}
        {#if !app.rows && app.status?.kind === 'loading'}
          <!-- While Docker answers: the search, the caption and the container rows as placeholders in the real rows' boxes. -->
          {#if !app.compact}
            <div class="ct-search" aria-hidden="true" inert><CollectionSearch placeholder="Find a container" /></div>
          {/if}
          <div class="ct-loading" aria-busy="true" data-testid="inventory-loading" inert>
            <p class="ct-caption skeleton-text" aria-hidden="true">7 containers · 4 running</p>
            <ContainerRows loading rows={placeholderRecords(lifecycle())} compact={app.compact} {switches} />
          </div>
        {:else if !app.rows}
          <EmptyState glyph="exclamationmark_triangle" role="status" title={app.status?.title} message={app.status?.message}
            actionLabel="Refresh" actionTestId="refresh-docker" onAction={() => refresh()} data-testid="docker-status" />
        {:else}
          {#if !app.compact}<div class="ct-search">{@render searchBar()}</div>{/if}
          {#if rows.length}
            <p class="ct-caption" role="status" data-testid="docker-status">{summary()}</p>
            <ContainerRows {rows} compact={app.compact} {switches} selection={app.selection} busy={app.busy} {open} {toggle} />
          {:else if app.query.trim()}
            <EmptyState glyph="search" title="No Matching Containers" message={summary()} role="status" data-testid="docker-status" />
          {:else}
            <EmptyState glyph="cube" title="No Containers" message="No containers in this Docker scope."
              actionLabel={can('create') ? undefined : 'Refresh'} onAction={() => refresh()} role="status" data-testid="empty" />
          {/if}
        {/if}
      {:else if app.section === 'recipes'}
        {@const loading = !recipes.list && !recipes.failed}
        {#if !app.compact}<div class="ct-search">{@render recipeSearch()}</div>{/if}
        {#if loading}
          <div aria-busy="true">{@render placeholderRows()}</div>
        {:else if !recipes.list?.length}
          {#if recipes.failed}
            <EmptyState glyph="exclamationmark_triangle" title="Recipes Didn’t Load" message={recipes.status}
              role="status" data-testid="recipe-status" actionLabel="Retry" actionTestId="retry-recipes" onAction={() => reloadRecipes()} />
          {:else}
            <EmptyState glyph="doc_text" title="No Recipes" message="Image recipes you save appear here."
              role="status" data-testid="recipe-status" />
          {/if}
        {:else}
          <p class="ct-caption" role="status" data-testid="recipe-status">
            <span>{recipes.status}</span>
            {#if recipes.failed}
              <Link role="button" data-testid="retry-recipes" onClick={() => reloadRecipes()}>Retry</Link>
            {/if}
          </p>
          {#if !matchingRecipes.length}
            <EmptyState glyph="search" title="No Matching Recipes" message="Try another image name." data-testid="recipe-no-results" />
          {:else}
          <List mediaList inset strong dividers class="ct-rows nc-records" aria-label="Image recipes" data-testid="recipe-list">
            {#each matchingRecipes as recipe (recipe.id)}
              <ListItem link="#" chevronCenter title={recipe.name} footer="Image recipe" data-testid="recipe-row"
                onClick={event => editRecipe(recipe, event.currentTarget)}
                {@attach itemLink({ 'data-testid': 'edit-recipe', role: 'button', 'aria-label': 'Edit ' + recipe.name })}>
                {#snippet media()}<span class="ct-tile ct-tile--recipe"><Icon f7="doc_text" aria-hidden="true" /></span>{/snippet}
              </ListItem>
            {/each}
          </List>
          {/if}
        {/if}
      {:else if can(app.section)}
        {@const loading = !app.resources && !app.resourcesError}
        {#if loading}
          <div aria-busy="true">{@render placeholderRows()}</div>
        {:else if app.resourcesError}
          <EmptyState glyph={place.symbol} role="status" title={place.label + ' Didn’t Load'} message={app.resourcesError}
            data-testid="resource-status" />
        {:else if !app.resources?.length}
          <EmptyState glyph={place.symbol} role="status" title={'No ' + place.label} data-testid="resource-status" />
        {:else}
          <p class="ct-caption" role="status" data-testid="resource-status">
            {app.resources.length} {app.resources.length === 1 ? place.label.slice(0, -1).toLocaleLowerCase() : place.label.toLocaleLowerCase()}
          </p>
          <List mediaList inset strong dividers class="ct-rows nc-records" aria-label={place.label} data-testid="resource-list">
            {#each app.resources as item (item.id ?? item.name)}
              <ListItem title={item.name} footer={item.summary || undefined}>
                {#snippet media()}<span class="ct-tile"><Icon f7={place.symbol} aria-hidden="true" /></span>{/snippet}
              </ListItem>
            {/each}
          </List>
        {/if}
      {:else}
        <EmptyState glyph={place.symbol} title={place.label + ' Unavailable'} data-testid="unavailable-copy"
          message={place.label + ' are unavailable with this Docker provider.'} />
      {/if}
      <p class="ct-visually-hidden" role="status" data-testid="loading-status">{loadingStatus}</p>
    </PageContent>
  </Page>
</section>
