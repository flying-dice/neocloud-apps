<script>
  import Chip from 'framework7-svelte/components/chip.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { look, state } from '../../service.js';

  let { record, testId = 'service-state' } = $props();
  let appearance = $derived(look(record));
</script>

<Chip class="sv-pill" data-tone={appearance.tone} data-testid={testId}>
  <Icon f7={appearance.badge} size={14} aria-hidden="true" />{state(record)}
</Chip>
