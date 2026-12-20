<script lang="ts">
  import RowLabel from './RowLabel.svelte';
  import type { Problem } from './types.ts';

  // The server's problem as a row (decision 006): an orange tile with the warning symbol, the title, and the reason
  // under it, read as one. With `onselect` (at the top of Names) it opens the DNS page.
  let { problem, onselect }: { problem: Problem; onselect?: () => void } = $props();
</script>

<nc-row accessory={onselect ? 'chevron' : undefined} aria-label={`${problem.title}, ${problem.reason}`}
  data-testid={onselect ? 'server-problem' : 'problem'} {onselect}>
  <RowLabel symbol="exclamationmark.triangle.fill" tile="systemOrange" title={problem.title} subtitle={problem.reason} inset={12} />
</nc-row>
