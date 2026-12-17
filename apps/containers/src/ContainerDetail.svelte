<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import ContainerOverview from './components/organisms/ContainerOverview.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { app, can, lifecycle, perform, sectionLabel, selected, setView, showList } from './containers.svelte.js';
  import { READ_ONLY, facts, isUp, logLine, look, stackOf, stackTitle } from './container.js';
  import { openMenu } from './transients.svelte.js';

  let record = $derived(app.detail);
  let busy = $derived(!!app.busy);
  let loading = $derived(!record && !!app.selection && app.detailStatus === 'Loading container…');
  // Another container opens at the top of the inspector; a background refresh of the same one keeps the scroll.
  let body = $state();
  $effect(() => {
    app.selection;
    const scroller = body?.closest('.page-content');
    if (scroller) scroller.scrollTop = 0;
  });
  let readingLogs = $derived(!!record && app.view === 'logs' && can('logs') && !app.logs && !app.logsError);
  // One status outside the busy regions, so a slow answer is still announced (a busy region may hold its live updates).
  let loadingStatus = $derived(loading ? 'Loading Container' : readingLogs ? 'Reading the container’s output' : '');
  const views = [['logs', 'Logs'], ['details', 'Details']];

  function more(event) {
    const current = record;
    const up = isUp(current);
    openMenu('More for container', [
      { label: up ? 'Stop' : 'Start', glyph: up ? 'stop' : 'play_fill', testid: 'menu-toggle',
        run: () => perform(current.id, up ? 'stop' : 'start') },
      { label: 'Restart', glyph: 'arrow_clockwise', testid: 'menu-restart', run: () => perform(current.id, 'restart') },
    ], event.currentTarget);
  }

  /** The view picker is a tab list: the arrow keys, Home and End move between Logs and Details. */
  function viewKey(event) {
    const at = views.findIndex(([view]) => view === app.view);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: views.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const [view] = views[(to + views.length) % views.length];
    setView(view);
    event.currentTarget.querySelector(`[data-view="${view}"]`)?.focus();
  }
</script>

{#snippet back()}
  <Link id="back" role="button" aria-label={'Back to ' + sectionLabel()} data-testid="back-to-containers" onClick={() => showList()}>
    <Icon f7="chevron_left" aria-hidden="true" /><span>{sectionLabel()}</span>
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="inspector-title" class="ct-heading" tabindex="-1">Container</h2>{/snippet}
{#snippet moreLink()}
  <Link role="button" class="ct-more" aria-label="More for container" aria-haspopup="menu" disabled={busy} aria-disabled={String(busy)}
    data-testid="detail-more" onClick={more}>
    <Icon f7="ellipsis" aria-hidden="true" />
  </Link>
{/snippet}

{#snippet consoleLines()}
  <div class="ct-console skeleton-text" aria-hidden="true">
    {#each ['09:41:02 INFO Loaded configuration', '09:41:02 INFO Admin endpoint ready', '09:41:03 INFO Listening on :443',
      '09:44:15 INFO GET /healthz 200 1.2ms', '09:46:18 INFO GET /api/notes 200 14.6ms'] as text (text)}<span>{text}</span>{/each}
  </div>
{/snippet}

{#snippet viewPicker(placeholder)}
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <Segmented strong round class="ct-views" role={placeholder ? undefined : 'tablist'} aria-label={placeholder ? undefined : 'Inspector views'}
    aria-hidden={placeholder ? 'true' : undefined} inert={placeholder} onkeydown={placeholder ? undefined : viewKey}
    data-testid={placeholder ? 'inspector-views-placeholder' : 'inspector-views'}>
    {#each views as [view, title] (view)}
      <Button type="button" small active={app.view === view} role="tab" aria-selected={String(app.view === view)}
        tabindex={app.view === view ? 0 : -1} data-view={view} onClick={() => setView(view)}>{title}</Button>
    {/each}
  </Segmented>
{/snippet}

<!-- The card's inspector: Container in the bar with More; the container's tile, name, image, stack and state; Stop and
     Restart; Logs and Details; then the recent output or the redacted inspection. The phone reaches it from a row, with
     Back to the list. -->
<section id="inspector" class="ct-pane ct-detail" aria-labelledby="inspector-title" data-testid="inspector" inert={app.primaryOpen}>
  <Page pageContent={false}>
    <Navbar outline={!app.compact} left={app.compact ? back : undefined} title={barTitle} right={record && lifecycle() ? moreLink : undefined} />
    <PageContent>
      <div class="ct-detail-body" bind:this={body} aria-busy={loading ? 'true' : undefined} data-testid="inspector-body">
        {#if loading}
          <!-- While the container is inspected: its header, actions, the view picker and the chosen view as placeholders in
               the boxes the container will fill. The status is outside, so it is announced and kept while this region is busy. -->
          {@const listed = selected() ?? {}}
          <!-- In the loaded header's fonts with its words as bars, as the list's placeholder rows, so a long name wraps as it will. -->
          <div class="ct-placeholder" aria-hidden="true" inert>
            <header class="ct-hero">
              <span class="ct-tile ct-tile--large skeleton-block"></span>
              <div class="ct-hero-text">
                <p class="ct-hero-title"><span class="ct-bar">{listed.name || 'container'}</span></p>
                <p class="ct-footnote ct-mono"><span class="ct-bar">{listed.image || 'Image unavailable'}</span></p>
                <!-- The stack line, when the listed container belongs to a Compose stack -->
                {#if stackOf(listed)}
                  <p class="ct-footnote"><Icon f7="square_stack_3d_up" size={12} aria-hidden="true" /><span class="ct-bar">{stackTitle(stackOf(listed))}</span></p>
                {/if}
              </div>
            </header>
            {#if lifecycle()}
              <div class="ct-actions"><span class="ct-action-block skeleton-block"></span></div>
            {/if}
          </div>
          <!-- The read-only note is known before the container is: drawn as it will be, so it wraps as it will. -->
          {#if !lifecycle()}<p class="ct-note" aria-hidden="true">{READ_ONLY}</p>{/if}
          {@render viewPicker(true)}
          {#if app.view === 'logs' && can('logs')}
            <section class="ct-logs" aria-hidden="true">
              <div class="ct-logs-heading"><p class="ct-section-title" data-testid="logs-heading-placeholder">Recent output</p></div>
              {@render consoleLines()}
            </section>
          {:else if app.view !== 'logs'}
            <div class="skeleton-text" aria-hidden="true" inert>
              {#each [0, 1] as group (group)}
                <BlockTitle>Group title</BlockTitle>
                <List inset strong dividers class="ct-facts">
                  {#each [0, 1, 2] as index (index)}<ListItem title="Fact name" after="Value" />{/each}
                </List>
              {/each}
            </div>
          {/if}
        {:else if !record}
          <EmptyState glyph="cube" heading="h3" role="status" data-testid="inspect-status"
            title={app.selection ? 'Container Unavailable' : 'No Container Selected'}
            message={app.selection ? app.detailStatus : 'Select a container to inspect it.'} />
        {:else}
          {@const { label } = look(record)}
          <ContainerOverview {record} pendingId={app.busy} controllable={lifecycle()} restartable={can('restart')}
            error={app.actionError} onAction={perform} />
          {@render viewPicker(false)}
          {#if app.view === 'logs'}
            {#if can('logs')}
              <section class="ct-logs" aria-labelledby="logs-title">
                <div class="ct-logs-heading">
                  <h4 id="logs-title" class="ct-section-title">Recent output</h4>
                  {#if isUp(record)}
                    <span class="ct-footnote ct-state" data-tone="green" data-testid="logs-live">
                      <Icon f7="circle_fill" size={9} aria-hidden="true" /><span>Live</span>
                    </span>
                  {/if}
                </div>
                {#if app.logs?.length}
                  <pre class="ct-console" data-testid="logs">{#each app.logs as line, index (index)}{@const part = logLine(line)}{#if part.level}<span data-tone="gray">{part.time}</span> <span data-tone={part.tone}>{part.level}</span>{part.text}{:else}{part.text}{/if}{'\n'}{/each}</pre>
                {:else if app.logs}
                  <p class="ct-note" data-testid="logs">This container hasn’t written anything.</p>
                {:else if app.logsError}
                  <p class="ct-note" role="status" data-testid="logs">{app.logsError}</p>
                {:else}
                  <!-- While the output is read: the console island with its first lines as placeholders. -->
                  <div aria-busy="true" data-testid="logs-loading">{@render consoleLines()}</div>
                {/if}
                {#if app.logs && !isUp(record)}<p class="ct-note">{label}. These are its last lines.</p>{/if}
                {#if app.logs && app.logsError}<p class="ct-note ct-error" role="alert">{app.logsError}</p>{/if}
              </section>
            {:else}
              <p class="ct-note" data-testid="logs-unavailable">Logs are unavailable with this Docker provider.</p>
            {/if}
          {:else}
            <div data-testid="container-details">
              {#each facts(record) as [title, rows] (title)}
                <section aria-label={title}>
                  <BlockTitle><h4 class="ct-heading">{title}</h4></BlockTitle>
                  <List inset strong dividers class="ct-facts">
                    {#each rows as [name, value, mono] (name)}
                      <ListItem title={name}>
                        {#snippet after()}<span class:ct-mono={mono}>{value}</span>{/snippet}
                      </ListItem>
                    {/each}
                  </List>
                </section>
              {/each}
            </div>
          {/if}
        {/if}
      </div>
      <p class="ct-visually-hidden" role="status" data-testid="inspect-loading-status">{loadingStatus}</p>
    </PageContent>
  </Page>
</section>
