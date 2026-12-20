<script lang="ts">
  import { app, canAdd, openAdd } from './store.svelte.ts';

  // The item column's bar on iPad (STYLE-GUIDE rules 19 and 20): Add Site outermost on the trailing side, and (`expand`)
  // the arrows that give the item the whole window, leading. Nothing on a phone, where the list's bar holds Add Site.
  let { expand = true }: { expand?: boolean } = $props();
</script>

{#if !app.compact}
  <nc-bar-item system-item="add" aria-label="Add Site" data-testid="add-site" disabled={!canAdd() || undefined} onclick={openAdd}></nc-bar-item>
  {#if expand}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
  {/if}
{/if}
