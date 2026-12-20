<script lang="ts">
  import LogScreen from './LogScreen.svelte';
  import PortScreen from './PortScreen.svelte';
  import UpstreamScreen from './UpstreamScreen.svelte';
  import DockerScreen from './DockerScreen.svelte';
  import type { Page } from './types.ts';

  // One of the DNS page's own pages: the log, or a setting's page, as iOS 18 Settings gives a setting with text its own
  // page. A setting is kept only when saved (decision 003).
  let { page }: { page: Page } = $props();
</script>

{#if page === 'log'}<LogScreen />{:else if page === 'port'}<PortScreen />{:else if page === 'upstream'}<UpstreamScreen />{:else}<DockerScreen />{/if}
