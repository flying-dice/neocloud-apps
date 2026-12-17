<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { clock, probes } from './telemetry.js';
  import { app, showProbeTrace, startProbe } from './telemetry.svelte.js';

  let probe = $derived(probes.find(item => item.id === app.probe));
  let run = $derived(app.probeRun?.kind === app.probe ? app.probeRun : null);
  let busy = $derived(Boolean(app.probeRun?.running));
</script>

{#if probe && app.capabilities.probes}
  <!-- A probe's screen (story 013, the prototype's Try It): what it does, Run, and its last run with Show Trace. -->
  <article class="tl-detail" data-testid="probe-detail" data-probe={probe.id}>
    <section class="tl-section" aria-labelledby="probe-what">
      <BlockTitle><h3 id="probe-what" class="tl-heading">What It Does</h3></BlockTitle>
      <Block strong inset class="tl-explain">{probe.explain}</Block>
      <p class="tl-footer">{probe.footer}</p>
    </section>
    <section class="tl-section">
      <!-- While any probe runs, Run is disabled and out of the Tab order: one runs at a time. Framework7's `disabled` only
           adds its disabled class, so the attachment disables the native button too. -->
      <Button type="button" fill round large id="probe-run" class="tl-action" data-testid="probe-run" disabled={busy}
        {@attach button => { button.disabled = busy; }} onclick={() => startProbe(probe.id)}>{run?.running ? 'Running…' : 'Run ' + probe.title}</Button>
      {#if busy && !run}
        <p class="tl-footer" role="status" data-testid="probe-status">Another probe is running. One runs at a time.</p>
      {:else if run?.running}
        <p class="tl-footer" role="status" data-testid="probe-status">The trace appears under Traces in a moment.</p>
      {:else if run?.unavailable}
        <p class="tl-footer tl-tone" data-tone="red" role="status" data-testid="probe-status">{run.unavailable}</p>
      {/if}
    </section>
    {#if run?.result}
      <section class="tl-section" aria-labelledby="probe-last-run">
        <BlockTitle><h3 id="probe-last-run" class="tl-heading">Last Run</h3></BlockTitle>
        <List strong inset dividers class="tl-facts" data-testid="probe-result">
          <ListItem title="Finished">
            {#snippet after()}<time datetime={run.finished}>{clock(run.finished, false)}</time>{/snippet}
          </ListItem>
          <ListItem title="Result">
            {#snippet after()}<span class="tl-tone" data-tone={run.failed ? 'red' : undefined} role="status">{run.result}</span>{/snippet}
          </ListItem>
          <ListItem link="#" {@attach linkClick(showProbeTrace)}
            {@attach itemLink({ role: 'button', 'data-testid': 'probe-show-trace' })}>
            {#snippet title()}<span class="tl-tone" data-tone="tint">Show Trace</span>{/snippet}
          </ListItem>
        </List>
        {#if app.linkNotice}<p class="tl-footer tl-tone" data-tone="red" role="status" data-testid="link-notice">{app.linkNotice}</p>{/if}
      </section>
    {/if}
  </article>
{:else}
  <div class="tl-detail" data-testid="probe-detail">
    <!-- Without probes the list says so, and the detail stays empty, as Traces does. -->
    {#if app.capabilities.probes}
      <EmptyState heading="h3" glyph="play_circle" title="Run a Probe" message="Its trace appears under Traces a moment after it finishes." />
    {/if}
  </div>
{/if}
