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
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import PublishedSites from './components/molecules/PublishedSites.svelte';
  import EmptyState from './EmptyState.svelte';
  import Info from './Info.svelte';
  import Notice from './Notice.svelte';
  import StatusCard from './StatusCard.svelte';
  import { searchField } from './attachments.js';
  import {
    app, choose, loading, offered, openSheet, reload, search, setOn, setPrimaryOpen, statusPlace, toggleSearch, visibleSites,
  } from './pages.svelte.js';
  import { placeholderSites, plural, siteLine } from './site.js';

  let rows = $derived(visibleSites());
  let caps = $derived(offered());
  let canAdd = $derived(app.loaded && !app.problem && !app.busy && app.sites.length < 100);
  const titles = { sites: 'Sites', settings: 'Settings', log: 'Server Log' };
</script>

{#snippet sidebarToggle()}
  <Link id="sidebar-toggle" role="button" aria-label="Open sidebar" aria-controls="sidebar" aria-expanded={String(app.primaryOpen)}
    data-testid="sidebar-toggle" onClick={() => setPrimaryOpen(true, true)}>
    <Icon f7={app.compact ? 'chevron_left' : 'sidebar_left'} aria-hidden="true" />
  </Link>
{/snippet}
{#snippet addSite(testId)}
  <Link role="button" aria-label="Add Site" disabled={!canAdd} aria-disabled={String(!canAdd)} data-testid={testId} onClick={event => openSheet(event.currentTarget)}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet searchToggle()}
  <Link role="button" class="pg-search-toggle" aria-label="Search sites" aria-expanded={String(app.searching)}
    disabled={!app.sites.length} aria-disabled={String(!app.sites.length)} data-testid="search-toggle" onClick={toggleSearch}>
    <Icon f7="search" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet searchBar()}
  <!-- Typing and the clear control both reach onInput: Framework7's Input module clears the field with an
       input and a change event. -->
  <CollectionSearch {@attach restoreSearch} placeholder="Search Sites" autocomplete="off"
    value={app.query} data-testid="site-search" onInput={event => search(event.target.value)}
    {@attach searchField({ label: 'Search Sites', maxLength: 200 })} />
{/snippet}
{#snippet compactRight()}{@render addSite('compact-add-site')}{/snippet}
{#snippet wideRight()}{@render searchToggle()}{@render addSite('add-site')}{/snippet}
{#snippet count()}
  {#if loading()}
    <span class="skeleton-text" aria-hidden="true">3 sites</span>
  {:else}
    <span id="site-count" data-testid="site-count">{plural(rows.length, 'site')}</span>
  {/if}
{/snippet}
{#snippet sitesBarTitle()}
  <h1 id="sites-title" class="pg-heading" tabindex="-1">Sites</h1>
  <span class="subtitle pg-subtitle">{@render count()}</span>
{/snippet}
{#snippet sectionBarTitle()}<h1 id={app.section + '-title'} class="pg-heading" tabindex="-1">{titles[app.section]}</h1>{/snippet}

<!-- The sites collection has one title above the
     server's status, the count with search below and the sites on one island. Beside the sidebar the bar holds
     "Sites" over the count, search and Add Site, and the rows sit straight on the pane. -->
<section id="list" class="pg-pane pg-list" aria-labelledby={app.section + '-title'} aria-busy={String(!app.loaded || app.busy)}
  data-testid="list-pane" inert={app.primaryOpen}>
  <Page pageContent={false} withNavbarLarge={!app.wide && app.section === 'sites'}>
    {#if app.wide}
      <Navbar outline={false} title={app.section === 'sites' ? sitesBarTitle : sectionBarTitle}
        right={app.section === 'sites' ? wideRight : undefined} />
    {:else if app.section === 'sites'}
      <Navbar large outline={false} class="nc-centered" title="Sites" titleLarge={sectionBarTitle}
        left={sidebarToggle} right={app.compact ? undefined : compactRight} {@attach collectionTitle} />
    {:else}
      <Navbar outline={false} class="nc-centered" title={sectionBarTitle} left={sidebarToggle} />
    {/if}
    {#if app.section === 'sites' && app.compact}
      <CollectionToolbar search={app.searching || !app.problem ? searchBar : undefined}>
        {@render compactRight()}
      </CollectionToolbar>
    {/if}
    <PageContent class="pg-fill">
      {#if app.section !== 'sites'}
        {#if statusPlace() === 'list'}<StatusCard />{/if}
        <Notice />
        <Info />
      {:else}
        {#if statusPlace() === 'list' && (!app.compact || app.problem)}<StatusCard />{/if}
        {#if !app.wide}
          <div class="nc-count pg-count">{@render count()}</div>
        {/if}
        {#if !app.compact && (app.searching || (!app.wide && !app.problem))}
          <div class="nc-search-inset">{@render searchBar()}</div>
        {/if}
        {#if rows.length && !caps.has('switch')}
          <BlockFooter class="pg-limits" id="list-state-limits" data-testid="list-state-limits">This provider can’t turn sites on or off.</BlockFooter>
        {/if}
        {#if statusPlace() !== 'detail'}<Notice />{/if}

        {#if loading()}
          <!-- While the first read is on its way: the card's three rows as skeletons in the real rows' boxes (the status
               says Pages is loading). -->
          {#if app.compact && statusPlace() === 'list'}
            <p class="pg-visually-hidden" role="status" data-testid="loading-status">Loading Pages</p>
          {/if}
          <div aria-busy="true" data-testid="sites-loading" inert>
            <List mediaList menuList={!app.compact} inset={app.compact} strong={app.compact} dividers={app.compact}
              class="pg-sites nc-records skeleton-text" aria-hidden="true">
              {#each placeholderSites as site (site.name)}
                <ListItem link="#" chevronCenter title={site.name}>
                  {#snippet subtitle()}<span class="pg-line pg-mono">{site.folder}</span>{/snippet}
                  {#snippet text()}<span class="pg-line">{siteLine(site, null, '')}</span>{/snippet}
                  {#snippet media()}<span class="pg-tile skeleton-block"></span>{/snippet}
                  {#snippet root()}<span class="pg-trailing skeleton-block pg-switch-block"></span>{/snippet}
                </ListItem>
              {/each}
            </List>
          </div>
        {:else if rows.length}
          <PublishedSites {rows} selected={app.selected} compact={app.compact} server={app.server} problem={app.problem}
            canSwitch={caps.has('switch')} locked={app.busy || app.switching !== null || Boolean(app.problem)} {choose} {setOn} />
        {:else if !app.busy || app.loaded}
          {#if app.query.trim()}
            <EmptyState glyph="search" title="No Results" message={'No site matches “' + app.query.trim() + '”.'}
              data-testid="list-empty" />
          {:else if app.problem && !app.sites.length}
            <EmptyState glyph="exclamationmark_triangle" role="status" title={app.loadFailure ? 'Pages Didn’t Load' : 'Hosting unavailable'}
              message={app.problem} actionLabel="Try Again" actionTestId="retry-load" actionDisabled={app.busy}
              onAction={() => reload()} data-testid="list-empty" />
          {:else if app.loaded}
            <EmptyState glyph="globe" title="No Sites" message="No sites yet. An operator-approved folder can be published as a site." data-testid="list-empty" />
          {/if}
        {/if}
      {/if}
    </PageContent>
  </Page>
</section>
