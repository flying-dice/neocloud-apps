<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { isOn } from '../../site.js';

  let { site, large = false, skeleton = false } = $props();
</script>

<span class="pg-tile" class:pg-tile--large={large} class:skeleton-block={skeleton}
  data-tone={isOn(site) ? 'tint' : 'gray'} data-testid="site-tile">
  {#if !skeleton}<Icon f7="globe" aria-hidden="true" />{/if}
</span>
