<script lang="ts">
  import IssueScreen from './IssueScreen.svelte';
  import PageScreen from './PageScreen.svelte';
  import type { Item } from './types.ts';

  // The open item, or a page pushed over it: `index` is its place in that chain (0 is the open item), which going back
  // to it restores (store.svelte.ts poppedTo).
  let { item, index }: { item: Item; index: number } = $props();
</script>

{#if item.kind === 'issue'}
  <IssueScreen id={item.id} screen={'item-' + index} />
{:else}
  <PageScreen id={item.kind === 'page' ? item.id : null} screen={'item-' + index} pushed={index > 0} />
{/if}
