<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { collectionTitle } from './collection.js';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import EmptyState from './EmptyState.svelte';
  import { searchField } from './attachments.js';
  import { app, choose, currentFilter, emptyMessage, refresh, search, setFiltersOpen, summary, unreadable, visible } from './services.svelte.js';
  import ServiceReadings from './components/molecules/ServiceReadings.svelte';

  let rows = $derived(visible());
  let searched = $derived(!!app.query.trim() || app.filter !== 'all');
</script>

{#snippet searchBar()}
  <CollectionSearch {@attach restoreSearch} placeholder="Find a service"
    autocomplete="off" value={app.query} data-testid="search" onInput={event => search(event.target.value)}
    {@attach searchField({ label: 'Find a service', maxLength: 200 })} />
{/snippet}

{#snippet spinner()}<Preloader size={28} />{/snippet}

{#snippet filtersToggle()}
  <!-- The card draws no Refresh control: the list refreshes on its own (story 011) and a stale reading offers Try Again. -->
  <Link id="filters-back" role="button" aria-label="Filters" aria-controls="filters"
    aria-expanded={String(app.filtersOpen)} data-testid="filters-back" onClick={() => setFiltersOpen(true)}>
    <Icon f7="slider_horizontal_3" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}<h1 id="inventory-title" class="sv-heading" tabindex="-1">Services</h1>{/snippet}

<!-- The card's list: the large title, the search field, the filter's name and the count, then the services. The phone
     and the overlay layout open the filters from the bar. -->
<section id="inventory" class="sv-pane sv-list" aria-labelledby="inventory-title" data-testid="inventory" inert={app.filtersOpen}>
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <!-- The large title sits in the bar, level with the filters toggle, as the cards draw it. -->
    <Navbar outline={false} class="sv-title-bar" large={app.compact} title={app.compact ? 'Services' : barTitle}
      {@attach app.compact ? collectionTitle : undefined}
      titleLarge={app.compact ? barTitle : undefined} right={app.inventory && !app.wide ? filtersToggle : undefined} />
    {#if app.inventory && app.compact}<CollectionToolbar search={searchBar} />{/if}
    <PageContent class="sv-fill">
      {#if !app.inventory && app.status}
        <EmptyState data-testid="status" role="status" symbol={app.status.kind === 'loading' ? spinner : undefined}
          glyph={app.status.kind === 'unavailable' ? 'gear_alt' : 'exclamationmark_triangle'} title={app.status.title}
          message={app.status.message} actionLabel={app.status.kind === 'loading' ? undefined : 'Try Again'}
          actionTestId="retry" onAction={() => refresh()} />
      {:else if app.inventory}
        {#if !app.compact}<div class="sv-search">{@render searchBar()}</div>{/if}
        <p class="sv-summary">
          <span class="sv-summary-filter">{currentFilter().label}</span><span data-testid="count">{summary()}</span>
        </p>
        {#if unreadable()}<p class="sv-summary" role="status" data-testid="partial">{unreadable()}</p>{/if}
        {#if app.status}
          <Block strong inset class="sv-notice" role="status" data-testid="status">
            <p><strong>{app.status.title}.</strong> {app.status.message}</p>
            <Button small tonal round data-testid="retry" onClick={() => refresh()}>Try Again</Button>
          </Block>
        {/if}
        {#if rows.length}
          <ServiceReadings {rows} selection={app.selection} compact={app.compact} busy={app.busy} {choose} />
        {:else}
          <EmptyState data-testid="empty" glyph={searched ? 'search' : 'gear_alt'}
            title={searched ? 'No Matching Services' : 'No Services'} message={emptyMessage()} />
        {/if}
      {/if}
    </PageContent>
  </Page>
</section>
