<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { kindOf } from '../../agent.js';

  let { agent, small = false } = $props();
  const kind = $derived(kindOf(agent));
</script>

<span class="ag-tile" class:ag-tile-small={small} data-tone={kind.tone} data-glyph={small ? undefined : kind.symbol}
  data-testid={small ? 'agent-author-tile' : 'agent-tile-' + agent.id}>
  {#if agent.picture}
    <img class="ag-tile-image" src={agent.picture} alt="" />
  {:else}
    <Icon f7={kind.symbol} aria-hidden="true" />
  {/if}
</span>
