<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import { app, dockerLabel, loading, status } from './pages.svelte.js';

  let current = $derived(status());
  let glyph = $derived(current.tone === 'green' ? 'checkmark_circle_fill' : 'exclamationmark_triangle_fill');
</script>

<!-- The server's status (story 001): a strong block in its tone with the Docker in use, one live region from the first
     read on. While the first read is on its way it says Pages is loading, with skeletons for its two lines. -->
<Block strong inset class={'pg-callout' + (loading() ? ' skeleton-text' : '')} data-tone={loading() ? 'gray' : current.tone}
  role="status" data-testid={loading() ? 'server-status-loading' : 'server-status'}>
  {#if loading()}
    <span class="pg-visually-hidden" data-testid="loading-status">Loading Pages</span>
    <strong class="pg-callout-title" aria-hidden="true"><Icon f7="circle_fill" size={15} />Serving 2 sites</strong>
    <span aria-hidden="true">Docker · This Mac</span>
  {:else}
    <strong class="pg-callout-title">
      {#if app.busy && app.loaded}<Preloader size={15} />{:else}<Icon f7={glyph} size={15} aria-hidden="true" />{/if}
      <span>{current.label}</span>
    </strong>
    <span>{dockerLabel()}</span>
  {/if}
</Block>
