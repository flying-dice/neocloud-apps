<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { tileSymbol } from '../../dns.js';

  let { row, large = false } = $props();
</script>

<span class="dn-tile" class:dn-tile--large={large} data-testid="record-tile">
  <Icon f7={tileSymbol(row)} aria-hidden="true" />
</span>
