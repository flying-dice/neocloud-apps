<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Facts from '../../Facts.svelte';
  import LogTimestamp from '../atoms/LogTimestamp.svelte';
  import { severityTone, titleCase } from '../../telemetry.js';

  let { line, traces, notice = '', onTrace } = $props();
  let facts = $derived([
    ['Written By', line.app, true], ['Node', line.node, true], ['Revision', line.revision, true], ['Log ID', String(line.id), true],
    ...(traces && line.trace ? [['Trace', line.trace, true], ['Span', line.span ?? 'None', true]] : []),
  ]);
</script>

<article class="tl-detail" data-testid="log-detail" data-level={line.level}>
  <header class="tl-header">
    <h3 class="tl-detail-title tl-tone" data-tone={severityTone[line.level]}>{titleCase(line.level)}</h3>
    <p class="tl-mono tl-message">{line.message}</p>
    <LogTimestamp {line} expanded />
  </header>
  <Facts test="log-facts" rows={facts} label="Details" />
  {#if traces}
    <!-- Jump from a log to its trace (story 011), offered by a provider with trace reads. -->
    <section class="tl-section">
      {#if line.trace}
        <Button type="button" fill round class="tl-action" data-testid="show-trace" onClick={() => onTrace(line)}>
          <Icon f7="flowchart" aria-hidden="true" />Show Trace
        </Button>
        {#if notice}<p class="tl-footer tl-tone" data-tone="red" role="status" data-testid="link-notice">{notice}</p>{/if}
      {:else}
        <p class="tl-footer" data-testid="no-trace">This log was written outside any call, so it has no trace.</p>
      {/if}
    </section>
  {/if}
</article>
