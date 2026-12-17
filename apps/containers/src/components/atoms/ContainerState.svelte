<script>
  import Chip from 'framework7-svelte/components/chip.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { look } from '../../container.js';

  let { record, busy = false, testId = 'container-state' } = $props();
  let appearance = $derived(look(record));
</script>

<Chip class="ct-pill" data-tone={appearance.tone} data-testid={testId}>
  {#if busy}<Preloader size={12} />{:else}<Icon f7={appearance.badge} size={12} aria-hidden="true" />{/if}<span>{appearance.label}</span>
</Chip>
