<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import EmptyState from './EmptyState.svelte';
  import Facts from './Facts.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { bar, clock, duration, fault, layerGlyph, layerTitle, layerTone, plural, severityGlyph, severityTone, timeline, titleCase } from './telemetry.js';
  import { app, chooseTrace, toggle } from './telemetry.svelte.js';

  let trace = $derived(app.detail);
  let steps = $derived(trace ? timeline(trace) : []);
  let failure = $derived(trace ? fault(trace) : null);
  let logs = $derived(trace ? trace.logs.slice().sort((a, b) => Date.parse(a.time) - Date.parse(b.time)) : []);
  let names = $derived(new Map(steps.map(({ span }) => [span.id, span.name])));
  /** The step a picked log was written in is marked in the timeline (story 007). */
  let marked = $derived(app.pick?.kind === 'span' ? app.pick.id : app.pick?.kind === 'log' ? logs[app.pick.id]?.span : null);
  const sortedAttributes = attributes => Object.entries(attributes).sort(([a], [b]) => a.localeCompare(b));
  const status = { ok: 'OK', error: 'Failed', unset: 'Not set' };
  /** The tracks' drawn width, so a bar can be at least 4 wide and stay on its track; before it is measured, the bar's
   * share of the track. */
  let trackRect = $state();
  function barBox({ start, width }) {
    const trackWidth = trackRect?.width ?? 0;
    if (!trackWidth) return { x: start * 100 + '%', width: width * 100 + '%' };
    const drawn = Math.min(Math.max(4, width * trackWidth), trackWidth);
    return { x: Math.min(start * trackWidth, trackWidth - drawn), width: drawn };
  }
</script>

{#if trace}
  <article class="tl-detail tl-trace" data-testid="trace-detail">
    <header class="tl-header">
      <h3 class="tl-detail-title tl-mono tl-trace-title" data-testid="trace-title">{trace.call}</h3>
      <p class="tl-trace-facts">{trace.app} · {duration(trace.durationMs)} · {plural(trace.spanCount, 'span')}</p>
      <p class="tl-mono tl-secondary tl-trace-id"><span><time datetime={trace.started}>{clock(trace.started)}</time> · <span aria-label={'Trace ID ' + trace.trace}>{trace.trace}</span></span></p>
    </header>
    {#if app.detailGone}
      <Block strong inset class="tl-callout" data-tone="gray" role="status" data-testid="trace-gone">
        <strong class="tl-callout-title"><Icon f7="clock" aria-hidden="true" /> This trace is no longer kept.</strong>
        <span>This is the last copy this window read.</span>
      </Block>
    {/if}
    {#if failure}
      <!-- A failure is said in words, counted and coloured red (decision 004) -->
      <Block strong inset class="tl-callout tl-fault" data-tone="red" data-testid="fault">
        <strong class="tl-callout-title"><Icon f7="exclamationmark_circle_fill" aria-hidden="true" /> {failure.title}</strong>
        <span>{failure.detail}</span>
      </Block>
    {/if}
    <section class="tl-section" aria-labelledby="timeline-title">
      <BlockTitle><h3 id="timeline-title" class="tl-heading">Timeline</h3></BlockTitle>
      <p class="tl-scale tl-secondary" aria-hidden="true"><span>0 ms</span><span>{duration(trace.durationMs)}</span></p>
      <List class="tl-steps" data-testid="timeline">
        {#each steps as { span, depth } (span.id)}
          {@const failed = span.status === 'error'}
          {@const expanded = app.pick?.kind === 'span' && app.pick.id === span.id}
          {@const box = barBox(bar(span, trace))}
          <ListItem link="#" noChevron class="tl-step" data-indent={Math.min(depth, 4)}
            {@attach linkClick(() => toggle('span', span.id))}
            {@attach itemLink({ role: 'button', 'data-testid': 'span-row', 'data-span': span.id, 'data-depth': depth,
              'aria-expanded': String(expanded), 'aria-current': marked === span.id ? 'true' : undefined,
              'aria-label': span.name + ', ' + layerTitle(span.layer) + ', ' + span.app + ', ' + duration(span.durationMs)
                + ', starts at ' + span.startMs + ' milliseconds' + (failed ? ', failed' : '') })}>
            <span class="tl-step-line">
              <span class="tl-mono tl-step-name tl-tone" data-tone={failed ? 'red' : undefined}>
                <Icon f7={failed ? 'exclamationmark_circle' : layerGlyph[span.layer]} class="tl-step-glyph" aria-hidden="true" />
                <span>{span.name}</span>
              </span>
              <span class="tl-tone" data-tone={layerTone[span.layer]}>{layerTitle(span.layer)}</span>
              <span class="tl-step-duration">{duration(span.durationMs)}</span>
            </span>
            <!-- The bar on the trace's own scale (decision 005): an 8 pt track in the separator colour 6 under the name, the
                 step's part of it in its layer's tone at 75 % and at least 4 wide, kept on the track; a failed step's at
                 30 % inside a 1.5 pt red outline -->
            <svg class="track" width="100%" height="14" display="block" aria-hidden="true" data-tone={layerTone[span.layer]}
              bind:contentRect={trackRect}>
              <rect y="6" width="100%" height="8" rx="4" fill="var(--tl-separator)"></rect>
              <rect class="bar" x={box.x} y="6" width={box.width} height="8" rx="4" fill="var(--tl-tone)" opacity={failed ? 0.3 : 0.75}></rect>
              {#if failed}
                <svg x={box.x} y="6" width={box.width} height="8">
                  <clipPath id={'bar-clip-' + span.id}><rect width="100%" height="8" rx="4"></rect></clipPath>
                  <rect width="100%" height="8" rx="4" fill="none" stroke="var(--tl-red)" stroke-width="3"
                    clip-path={'url(#bar-clip-' + span.id + ')'}></rect>
                </svg>
              {/if}
            </svg>
            {#snippet root()}
              {#if expanded}
                <Facts label={span.name + ' details'} test="span-details" rows={[
                  ['Layer', layerTitle(span.layer)], ['App', span.app], ['Status', status[span.status]], ['Started', '+' + span.startMs + ' ms'],
                  ['Duration', duration(span.durationMs)], ['Span ID', span.id, true],
                  ...sortedAttributes(span.attributes).map(([key, value]) => [key, value, true])]} />
              {/if}
            {/snippet}
          </ListItem>
        {/each}
      </List>
    </section>
    <section class="tl-section" aria-labelledby="trace-logs-title">
      <BlockTitle><h3 id="trace-logs-title" class="tl-heading">Trace Logs</h3></BlockTitle>
      {#if logs.length}
        <List class="tl-steps tl-trace-logs" data-testid="trace-logs">
          {#each logs as log, index (index)}
            {@const expanded = app.pick?.kind === 'log' && app.pick.id === index}
            <ListItem link="#" noChevron
              {@attach linkClick(() => toggle('log', index))}
              {@attach itemLink({ role: 'button', 'data-testid': 'trace-log-row', 'aria-expanded': String(expanded),
                'aria-label': titleCase(log.severity) + ', ' + log.message + ', ' + layerTitle(log.layer) + ', ' + clock(log.time) })}>
              <span class="tl-log-line tl-tone" data-tone={severityTone[log.severity]}>
                <Icon f7={severityGlyph[log.severity]} class="tl-log-glyph" aria-hidden="true" />
                <span>{log.message}</span>
              </span>
              {#snippet root()}
                {#if expanded}
                  <Facts label="Log details" test="trace-log-details" rows={[
                    ['Severity', titleCase(log.severity)], ['Layer', layerTitle(log.layer)], ['App', log.app], ['Time', clock(log.time)],
                    ['Step', log.span ? names.get(log.span) ?? log.span : 'None'], ...sortedAttributes(log.attributes ?? {})]} />
                {/if}
              {/snippet}
            </ListItem>
          {/each}
        </List>
      {:else}
        <p class="tl-footer">Nothing was logged in this trace.</p>
      {/if}
    </section>
  </article>
{:else}
  {@const loading = Boolean(app.trace && !app.detailFailure && !app.detailGone)}
  <div class="tl-detail" class:tl-trace={loading} data-testid="trace-detail">
    {#if app.trace && app.detailFailure}
      <EmptyState heading="h3" glyph="exclamationmark_triangle" title="Trace Didn’t Load" role="status" message={app.detailFailure}
        actionLabel="Try Again" actionTestId="trace-retry" onAction={() => chooseTrace(app.trace)} />
    {:else if app.trace && app.detailGone}
      <EmptyState heading="h3" glyph="clock" title="Trace No Longer Kept" role="status"
        message="This host keeps traces in memory only, so it may have restarted. Pick another trace from the list." />
    {:else if app.trace}
      <!-- While the trace is on its way: the spinner and "Reading what was recorded" (story 015), then its header, the
           Timeline's heading and scale and four steps drawn as Framework7's skeletons -->
      <p class="tl-summary tl-summary-flush" role="status" data-testid="trace-loading">
        <Preloader size={16} aria-hidden="true" /> Reading what was recorded
      </p>
      <div class="skeleton-text skeleton-effect-wave" aria-hidden="true">
        <header class="tl-header">
          <p class="tl-detail-title tl-mono tl-trace-title">notes.search</p>
          <p class="tl-trace-facts">Notes · 284 ms · 4 spans</p>
          <p class="tl-mono tl-trace-id">09:41:08.215 · 23bb709f80fa4db6</p>
        </header>
        <section class="tl-section">
          <p class="tl-heading tl-loading-heading">Timeline</p>
          <p class="tl-scale"><span>0 ms</span><span>284 ms</span></p>
          {#each [0, 1, 2, 3] as index (index)}
            <div class="tl-loading-step"><span class="tl-step-line">Search requested Page 284 ms</span><span class="skeleton-block tl-loading-track"></span></div>
          {/each}
        </section>
      </div>
    {:else if app.capabilities.traces}
      <EmptyState heading="h3" glyph="flowchart" title="Select a Trace" message="Choose a trace to read its timeline." />
    {/if}
  </div>
{/if}
