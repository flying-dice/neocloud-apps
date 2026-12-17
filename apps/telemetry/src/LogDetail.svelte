<script>
  import EmptyState from './EmptyState.svelte';
  import LogInspector from './components/organisms/LogInspector.svelte';
  import { app, currentLog, logGone, showTrace } from './telemetry.svelte.js';

  let line = $derived(currentLog());
</script>

{#if line}
  <LogInspector {line} traces={app.capabilities.traces} notice={app.linkNotice} onTrace={showTrace} />
{:else}
  <div class="tl-detail" data-testid="log-detail">
    <EmptyState heading="h3" glyph={logGone() ? 'clock' : 'text_alignleft'} title={logGone() ? 'Log Unavailable' : 'Select a Log'}
      message={logGone() ? 'This log is no longer available.' : 'Choose a log to read its details.'} />
  </div>
{/if}
