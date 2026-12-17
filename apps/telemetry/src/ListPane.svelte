<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { collectionTitle } from './collection.js';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import EmptyState from './EmptyState.svelte';
  import { field, linkClick, rowLink, searchField } from './attachments.js';
  import LogRecords from './components/molecules/LogRecords.svelte';
  import { levels } from './operator-logs.js';
  import { traceLimit } from './operator-traces.js';
  import { clock, duration, plural, probes, titleCase, tracesCount } from './telemetry.js';
  import {
    app, chooseLog, chooseProbe, chooseTrace, refresh, setLogFilter, setNavigation, setTraceQuery, toggleFailed, toggleSearch, traceFiltering,
    visibleLogs, visibleTraces,
  } from './telemetry.svelte.js';

  let logs = $derived(visibleLogs());
  let traces = $derived(visibleTraces());
  let incomplete = $derived(Boolean(app.failure || app.unavailable.length));
  let readFailure = $derived(app.failure || (app.unavailable.length ? 'Could not read logs from ' + app.unavailable.join(', ') + '.' : ''));
  let firstReadFailed = $derived(Boolean(readFailure && !app.records.length && !app.ready));
  let bounded = $derived(app.truncated && app.records.length === 300);
  let count = $derived(bounded ? logs.length + ' of 300+ Logs'
    : (logs.length === app.records.length ? '' : logs.length + ' of ') + app.records.length + ' Logs');
  let title = $derived({ traces: 'Traces', logs: 'Logs', probes: 'Try It' }[app.view] ?? 'Telemetry');
  const shownLevels = levels.filter(level => level !== 'trace');
</script>

{#snippet logSearch()}
  <CollectionSearch {@attach restoreSearch} id="log-search" class="tl-search" data-testid="log-search" placeholder="Find a log"
  value={app.query} onsearchbarsearch={(_, query) => setLogFilter('query', query)} onsearchbarclear={() => setLogFilter('query', '')}
  {@attach searchField('Find a log')} />
{/snippet}

{#snippet traceSearch()}
  <CollectionSearch {@attach restoreSearch} id="trace-search" class="tl-search" data-testid="trace-search" placeholder="Search by call or app"
    value={app.traceQuery} onsearchbarsearch={(_, query) => setTraceQuery(query)}
    onsearchbarclear={() => setTraceQuery('')} {@attach searchField('Search traces')} />
{/snippet}

{#snippet toggle()}
  <Link iconOnly role="button" id="sidebar-toggle" class="tl-bar-icon tl-sidebar-toggle" aria-label="Show sidebar"
    aria-controls="sidebar" aria-expanded={app.navOpen ? 'true' : 'false'} data-testid="sidebar-toggle" onclick={() => setNavigation(true)}>
    <Icon f7={app.compact ? 'chevron_left' : 'sidebar_left'} aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}
  <h1 id="list-title" class="tl-bar-title" tabindex="-1">{title}</h1>
{/snippet}
{#snippet actions()}
  {#if app.view === 'logs'}
    <Link iconOnly role="button" id="refresh" class="tl-bar-icon" aria-label="Refresh logs" data-testid="refresh" onclick={refresh}>
      <Icon f7="arrow_clockwise" aria-hidden="true" />
    </Link>
  {:else if app.view === 'traces' && app.capabilities.traces}
    <Link iconOnly role="button" class="tl-bar-icon" aria-label="Show Only Failed Traces" aria-pressed={app.failedOnly ? 'true' : 'false'}
      data-testid="failed-filter" onclick={toggleFailed}>
      <Icon f7={app.failedOnly ? 'line_horizontal_3_decrease_circle_fill' : 'line_horizontal_3_decrease'} aria-hidden="true" />
    </Link>
    {#if !app.compact}
      <Link iconOnly role="button" class="tl-bar-icon tl-plain-icon" aria-label="Search Traces" aria-expanded={app.searchOpen ? 'true' : 'false'}
        aria-controls="trace-search" data-testid="trace-search-toggle" onclick={toggleSearch}>
        <Icon f7="search" aria-hidden="true" />
      </Link>
    {/if}
  {/if}
{/snippet}

<!-- A read failure: the words in red with Try Again or Retry (story 015), over whatever is still shown -->
{#snippet failure(text, first, testid, retryId)}
  <Block strong inset class="tl-callout" data-tone="red">
    <p role="status" data-testid={testid}>
      {#if first}
        <strong class="tl-callout-title"><Icon f7="exclamationmark_circle_fill" aria-hidden="true" /> Telemetry Unavailable.</strong>
      {/if}
      <span>{text}</span>
    </p>
    <Button type="button" small tonal color="red" class="tl-callout-action" data-testid={retryId} onclick={refresh}>{first ? 'Try Again' : 'Retry'}</Button>
  </Block>
{/snippet}

<!-- While a list is on its way: the spinner and "Reading what was recorded" (story 015) over its rows drawn as Framework7's
     skeletons, a trace's three lines or a log's message and line. -->
{#snippet loadingRows(traces)}
  <p class="tl-summary" role="status" data-testid="list-loading-status">
    <Preloader size={16} aria-hidden="true" /> Reading what was recorded
  </p>
  <div aria-busy="true" data-testid="list-loading">
    <List mediaList inset={app.compact} strong={app.compact} dividers={app.compact} class="nc-records tl-rows skeleton-text skeleton-effect-wave" aria-hidden="true">
      {#each [0, 1, 2, 3] as index (index)}
        <ListItem class="tl-loading-row" title={traces ? 'notes.search.call' : 'Reader warmed the cache'}
          subtitle={traces ? 'Notes app · 284 ms' : 'Info · reader app'} text={traces ? '09:41:08 · 4 spans' : undefined} />
      {/each}
    </List>
  </div>
{/snippet}

<section id="logs-pane" class="tl-pane tl-list" data-testid="logs-pane" aria-labelledby="list-title" inert={app.navOpen}>
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} class="tl-bar nc-centered" left={toggle} right={actions}
      {@attach app.compact ? collectionTitle : undefined} large={app.compact}
      title={app.compact ? title : heading} titleLarge={app.compact ? heading : undefined} />
    {#if app.compact && app.view === 'logs'}
      <CollectionToolbar search={logSearch} />
    {:else if app.compact && app.view === 'traces' && app.capabilities.traces}
      <CollectionToolbar search={traceSearch} />
    {/if}
    <PageContent id="list-scroll" class="tl-scroll">
      {#if app.view === 'logs'}
        {#if !app.compact}{@render logSearch()}{/if}
        <List strong inset dividers class="tl-filters" aria-label="Filters">
          <ListInput label="Show" type="select" value={app.minimum}
            {@attach field({ id: 'severity-filter', 'data-testid': 'severity-filter' }, value => setLogFilter('minimum', value))}>
            {#each shownLevels as level (level)}<option value={level}>{titleCase(level)}</option>{/each}
          </ListInput>
          <ListInput label="Written By" type="select" value={app.writer}
            {@attach field({ id: 'writer-filter', 'data-testid': 'writer-filter' }, value => setLogFilter('writer', value))}>
            <option value="">All</option>
            {#each app.writers as writer (writer)}<option value={writer}>{writer}</option>{/each}
          </ListInput>
        </List>
        {#if readFailure}{@render failure(readFailure, firstReadFailed, 'read-status', 'retry')}{/if}
        {#if !(!app.records.length && (!app.ready || incomplete))}
          <h2 id="logs-count" class="tl-summary" data-testid="logs-count">{count}</h2>
        {/if}
        {#if logs.length}
          <LogRecords {logs} compact={app.compact} selection={app.selection} {chooseLog} />
        {:else if app.records.length}
          <EmptyState glyph="search" title="No Matching Logs" role="status"
            message={'Show ' + titleCase(app.minimum) + ' and above, written by ' + (app.writer || 'all apps')
              + (app.query.trim() ? ', matching “' + app.query.trim() + '”' : '') + '.'} />
        {:else if app.ready && !incomplete}
          <EmptyState glyph="text_alignleft" title="No Logs" role="status" message="The node returned no records from its apps." />
        {:else if !incomplete || app.loading}
          {@render loadingRows(false)}
        {/if}

      {:else if app.view === 'traces' && !app.capabilities.traces}
        <EmptyState glyph="flowchart" title="Traces Unavailable" data-testid="traces-unavailable" message="This node provides application logs." />

      {:else if app.view === 'traces'}
        {#if !app.compact && (app.searchOpen || app.traceQuery)}
          {@render traceSearch()}
        {/if}
        {#if app.traceFailure}{@render failure(app.traceFailure, !app.traces?.length, 'traces-status', 'traces-retry')}{/if}
        {#if app.traces?.length && traceFiltering()}
          <h2 class="tl-summary" data-testid="traces-count">{tracesCount(traces.length, app.traceTotal, true)}</h2>
        {/if}
        {#if traces.length}
          <List mediaList inset={app.compact} strong={app.compact} dividers={app.compact} class="nc-records tl-rows" aria-label="Traces" data-testid="trace-list">
            {#each traces as trace (trace.trace)}
              <ListItem link="#" noChevron={!app.compact}
                {@attach linkClick(() => chooseTrace(trace.trace))}
                {@attach rowLink(app.compact, 'trace-' + trace.trace, 'trace-row', trace.trace === app.trace, { 'data-trace': trace.trace })}>
                {#snippet title()}<span class="tl-mono call">{trace.call}</span>{/snippet}
                {#snippet subtitle()}
                  <span class="tl-line"><span>{trace.app}</span><span class="tl-trailing">{duration(trace.durationMs)}</span></span>
                {/snippet}
                {#snippet text()}
                  <span class="tl-footnote">
                    <span>{clock(trace.started, false)} · {plural(trace.spanCount, 'span')}</span>
                    {#if trace.failed}
                      <span class="tl-tone tl-failed" data-tone="red">
                        <Icon f7="exclamationmark_circle_fill" aria-hidden="true" /><span>{trace.failed} failed</span>
                      </span>
                    {/if}
                  </span>
                {/snippet}
              </ListItem>
            {/each}
          </List>
          {#if app.tracesTruncated}
            <p class="tl-summary" data-testid="traces-footer">Showing the newest {traceLimit} of {app.traceTotal}.</p>
          {/if}
        {:else if app.traces?.length}
          <EmptyState glyph="search" title="No Matching Traces" role="status"
            message={app.traceQuery.trim()
              ? 'No' + (app.failedOnly ? ' failed' : '') + ' trace matches “' + app.traceQuery.trim() + '”.'
              : 'No recorded trace has a failure.'} />
        {:else if app.traces}
          <EmptyState glyph="flowchart" title="No Traces Yet" role="status" message="Calls that apps make are recorded here." />
        {:else if !app.traceFailure}
          {@render loadingRows(true)}
        {/if}

      {:else if app.view === 'probes' && !app.capabilities.probes}
        <!-- Decision 012: the qualified node runs no probes, so Try It says so rather than offering a Run that cannot work. -->
        <EmptyState glyph="play_circle" title="Probes Unavailable" data-testid="probes-unavailable"
          message="This node provides application logs. Sample probes need a node that records traces." />

      {:else if app.view === 'probes'}
        <List mediaList inset={app.compact} strong={app.compact} dividers={app.compact} class="nc-records tl-rows" aria-label="Probes" data-testid="probe-list">
          {#each probes as probe (probe.id)}
            {@const run = app.probeRun?.kind === probe.id ? app.probeRun : null}
            <ListItem link="#" noChevron={!app.compact} title={probe.title} text={probe.explain}
              {@attach linkClick(() => chooseProbe(probe.id))}
              {@attach rowLink(app.compact, 'probe-' + probe.id, 'probe-row', probe.id === app.probe, { 'data-probe': probe.id })}>
              {#snippet media()}<Icon f7={probe.glyph} class="tl-probe-glyph" aria-hidden="true" />{/snippet}
              {#snippet footer()}
                {#if run?.running}<span>Running…</span>
                {:else if run?.result}<span class="tl-tone" data-tone={run.failed ? 'red' : undefined}>{run.result}</span>{/if}
              {/snippet}
            </ListItem>
          {/each}
        </List>

      {:else}
        {@render loadingRows(true)}
      {/if}
    </PageContent>
  </Page>
</section>
