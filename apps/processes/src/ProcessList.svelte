<script>
  import EmptyState from './EmptyState.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionToolbar from './CollectionToolbar.svelte';
  import CollectionSearch from './CollectionSearch.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Machine from './Machine.svelte';
  import { app, currentProcess, intervalLabel, openMenu, processes, refresh, scope, selectProcess, setSidebar } from './processes.svelte.js';
  import { count, cpuHeading, matches, ordered, sorts } from './process.js';
  import { disabledWhen, pressable } from './elements.js';
  import ProcessReadings from './components/molecules/ProcessReadings.svelte';

  let all = $derived(processes());
  let shown = $derived(ordered(all.filter(row => matches(row, app.query)), app.sort));
  // The chosen process stays listed when a search hides it.
  let rows = $derived.by(() => {
    const open = currentProcess();
    return open && !shown.includes(open) ? [open, ...shown] : shown;
  });
  let busiest = $derived(ordered(all, 'cpu')[0]?.id);
  let caption = $derived(count(all.length) + (all.length === 1 ? ' process' : ' processes'));
  let sortLabel = $derived(sorts.find(([key]) => key === app.sort)[1]);
  let machine = $derived(app.section === 'machine');
  let loading = $derived(!app.reading && !app.failure);
  let blocked = $derived(app.busy || app.ending);

  // Framework7's Searchbar names its field by the placeholder and draws Clear as a pointer-only span: name the field
  // for what it does, keep Clear in the keyboard's reach, and keep the field in step with the search.
  const searchField = field => {
    const input = field.querySelector('input');
    input.setAttribute('aria-label', 'Search processes');
    input.maxLength = 200;
    const clear = field.querySelector('.input-clear-button');
    if (clear) pressable(clear, 'Clear search');
    $effect(() => {
      if (input.value !== app.query) input.value = app.query;
      // Clear shows only while the field has text: out of the Tab order and unnamed while it is hidden.
      if (!clear) return;
      clear.tabIndex = app.query ? 0 : -1;
      clear.setAttribute('aria-hidden', app.query ? 'false' : 'true');
    });
  };
</script>

{#snippet searchBar()}
  <CollectionSearch {@attach restoreSearch} placeholder="Find a process"
    autocapitalize="none" autocorrect="off" spellcheck="false" value={app.query} class="processes-search"
    data-testid="process-search" {@attach searchField}
    onSearchbarSearch={(_, query) => { app.query = query; }} onSearchbarClear={() => { app.query = ''; }} />
{/snippet}

{#snippet title()}
  <h1 id="inventory-title" class="processes-heading" tabindex="-1">{machine ? 'This Machine' : 'Processes'}</h1>
{/snippet}
{#snippet sidebar()}
  <Button round id="sidebar-toggle" class="processes-glass" aria-label="Open sidebar" aria-controls="sidebar"
    aria-expanded={app.sidebarOpen} data-testid="sidebar-toggle" type="button" tabindex="0" onClick={() => setSidebar(true)}>
    <Icon aria-hidden="true" f7={app.compact ? 'chevron_left' : 'sidebar_left'} />
  </Button>
{/snippet}

<!-- Framework7's View keeps only its own props: the column around it carries the pane's name, test id and inertness. -->
<section id="inventory" class="processes-list-view" aria-labelledby="inventory-title" data-testid="inventory"
  inert={app.sidebarOpen || (app.compact && !machine && app.showDetail)}>
  <View>
    <Page class="nc-collection">
      {#snippet fixedContent()}
        {#if app.compact && !machine && !loading && app.reading}
          <CollectionToolbar search={searchBar} />
        {/if}
      {/snippet}
      <Navbar large title={machine ? 'This Machine' : 'Processes'} titleLarge={title} left={app.wide ? undefined : sidebar} outline={false} />
      <!-- One live region, outside the busy placeholders, that says the first reading is on its way -->
      <p class="processes-visually-hidden" role="status" data-testid="loading-status">{loading ? 'Reading the machine' : ''}</p>
      {#if loading}
        <!-- The first reading is on its way: the card's search, count, Sort, column heads and seven rows as Framework7's
             skeletons, in the boxes the reading then takes -->
        <div class="skeleton-text skeleton-effect-wave" aria-hidden="true">
          <div class="processes-header">
            {#if !machine && !app.compact}<span class="skeleton-block processes-search-block"></span>{/if}
            <div class="processes-headline">
              <span class="processes-caption">7 processes</span>
              {#if !machine}<span class="skeleton-block processes-sort-block"></span>{/if}
              <span class="skeleton-block processes-round-block"></span>
            </div>
          </div>
        </div>
        <div class="skeleton-text skeleton-effect-wave" aria-busy="true" data-testid="reading-loading">
          {#if !machine}
            <div aria-hidden="true">
              {#if app.compact}
                <p class="processes-unit">CPU</p>
              {:else}
                <p class="processes-columns-head"><span>Name</span><span>CPU</span><span>Memory</span></p>
              {/if}
              <List strong inset dividers class="processes-rows nc-records">
                {#each ['A long process name', 'A process name', 'A process', 'A process name', 'A long process name', 'A process', 'A process name'] as name, index (index)}
                  <ListItem link noChevron={!app.compact} class="process-row" title={name} footer="PID 00000 · user">
                    {#snippet media()}<span class="processes-tile"><Icon f7="square_stack_3d_up" /></span>{/snippet}
                    {#snippet after()}<span class="processes-cpu">00.0%</span><span class="processes-memory">000 MB</span>{/snippet}
                  </ListItem>
                {/each}
              </List>
            </div>
          {:else}
            <!-- This Machine: its four usage tiles and a group of facts -->
            <Machine placeholder />
          {/if}
        </div>
      {:else if !app.reading}
        <EmptyState glyph="exclamationmark_triangle" title="Couldn’t Read the Machine" role="status" data-testid="reading-status"
          message={'This machine could not be measured. ' + app.failure}
          actionLabel="Try Again" actionTestId="retry" onAction={() => refresh()} actionDisabled={blocked} />
      {:else}
        <div class="processes-header">
          {#if !machine && !app.compact}
            {@render searchBar()}
          {/if}
          <div class="processes-headline">
            <p class="processes-caption" data-testid="reading-caption">
              {machine ? intervalLabel() : caption}{#if app.failure}{' · Showing the last reading'}{/if}
            </p>
            {#if !machine}
              <Button round small type="button" class="processes-glass processes-sort" aria-label={'Sort by ' + sortLabel}
                aria-haspopup="menu" aria-expanded={app.menu?.kind === 'sort'} data-testid="process-sort" tabindex="0"
                onClick={event => openMenu('sort', event.currentTarget)}>
                <Icon aria-hidden="true" f7="line_horizontal_3_decrease" /><span>{sortLabel}</span>
              </Button>
            {/if}
            <Button round type="button" id="refresh" class="processes-glass" aria-label="Refresh" data-testid="refresh"
              {@attach disabledWhen(blocked)} onClick={() => refresh()}>
              <Icon aria-hidden="true" f7="arrow_clockwise" />
            </Button>
          </div>
        </div>
        {#if app.failure}
          <BlockFooter class="processes-error" role="status" data-testid="reading-status">
            This machine could not be measured. Showing the last reading. {app.failure}
            <Link role="button" data-testid="retry" disabled={blocked} aria-disabled={blocked ? 'true' : undefined}
              tabindex={blocked ? -1 : 0} onClick={() => { if (!blocked) refresh(); }}>Try Again</Link>
          </BlockFooter>
        {/if}
        {#if !machine}
          <div class="processes-panel" data-testid="process-panel">
            {#if rows.length}
              <ProcessReadings {rows} heading={cpuHeading(all)} selectedId={app.selected?.id} scope={scope()}
                {busiest} compact={app.compact} {selectProcess} />
            {/if}
            {#if !shown.length}
              <EmptyState glyph={all.length ? 'search' : 'list_bullet'} title={all.length ? 'No Results' : 'No Processes'} data-testid="empty-processes"
                message={all.length ? 'No process matches “' + app.query.trim() + '”. Search by name or PID.' : 'This machine did not report any programs.'} />
            {/if}
          </div>
        {:else}
          <Machine />
        {/if}
      {/if}
    </Page>
  </View>
</section>
