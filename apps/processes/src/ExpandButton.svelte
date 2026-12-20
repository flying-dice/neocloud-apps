<script lang="ts">
  // iPad (STYLE-GUIDE rule 19): the expand button at the leading edge of the item's bar gives it the whole window, and
  // its collapse arrows bring the list back. Not on a phone, where the item is already the whole window.
  import { app } from './store.svelte.ts';
</script>

{#if !app.compact}
  <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
    aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
{/if}
