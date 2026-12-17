<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import LogDetail from './LogDetail.svelte';
  import ProbeDetail from './ProbeDetail.svelte';
  import TraceDetail from './TraceDetail.svelte';
  import { probeTitle } from './telemetry.js';
  import { app, back, copyDetails, currentLog } from './telemetry.svelte.js';

  let traces = $derived(app.view === 'traces');
  let tryIt = $derived(app.view === 'probes');
  let canCopy = $derived(traces ? Boolean(app.detail && app.trace) : !tryIt && Boolean(currentLog()));
  let title = $derived(traces ? 'Trace' : tryIt ? (app.probe ? probeTitle(app.probe) : 'Try It') : 'Log');
  let backTo = $derived(traces ? 'Traces' : tryIt ? 'Try It' : 'Logs');
</script>

{#snippet backLink()}
  <Link iconOnly role="button" id="detail-back" class="tl-bar-icon tl-detail-back" aria-label={'Back to ' + backTo}
    data-testid="detail-back" onclick={back}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}
  <!-- Until the provider says what it records, the pane's title is a skeleton -->
  <h2 id="detail-title" class="tl-bar-title" tabindex="-1">
    {#if app.view}{title}{:else}<span class="skeleton-text skeleton-effect-wave" aria-hidden="true">Trace</span>{/if}
  </h2>
{/snippet}
{#snippet copy()}
  {#if canCopy}
    <Link iconOnly role="button" id="copy-details" class="tl-bar-icon" aria-label="Copy Details" data-testid="copy-details" onclick={copyDetails}>
      <Icon f7="doc_on_doc" aria-hidden="true" />
    </Link>
  {/if}
{/snippet}

<section id="detail-pane" class="tl-pane tl-detail-pane" data-testid="detail-pane" aria-labelledby="detail-title" inert={app.navOpen}>
  <Page pageContent={false}>
    <Navbar outline={false} class="tl-bar nc-centered" left={backLink} title={heading} right={copy} />
    <PageContent id="detail-scroll" class="tl-scroll">
      {#if app.copy && !app.copy.ok}
        <Block strong inset class="tl-callout" data-tone="red">
          <p role="status" data-testid="copy-status">The clipboard did not take it: this window may not write to it.</p>
          <Button type="button" small tonal color="red" id="copy-retry" class="tl-callout-action" data-testid="copy-retry" onclick={copyDetails}>Try Again</Button>
        </Block>
      {/if}
      {#if traces}
        <TraceDetail />
      {:else if tryIt}
        <ProbeDetail />
      {:else if app.view}
        <LogDetail />
      {/if}
    </PageContent>
  </Page>
</section>
