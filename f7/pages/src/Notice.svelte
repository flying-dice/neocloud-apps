<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { nativeDisabled } from './attachments.js';
  import { app, reload } from './pages.svelte.js';
</script>

<!-- What is wrong, the reason, and one Try Again (decision 006). The last known sites stay in view (decision 012). -->
{#if app.problem && (app.section !== 'sites' || app.sites.length)}
  <Block strong inset class="pg-callout" data-tone="orange" role="status" data-testid="notice">
    <strong class="pg-callout-title">
      <Icon f7="exclamationmark_triangle_fill" size={15} aria-hidden="true" />
      <span>{app.loadFailure ? 'Pages Didn’t Load' : 'Hosting unavailable'}</span>
    </strong>
    <span>{app.problem}</span>
    <span class="pg-callout-action">
      <Button type="button" small tonal round disabled={app.busy} data-testid="retry-load" onClick={() => reload()}
        {@attach nativeDisabled(app.busy)}>Try Again</Button>
    </span>
  </Block>
{/if}
