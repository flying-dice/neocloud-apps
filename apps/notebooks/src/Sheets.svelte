<script lang="ts">
  import { app, sheetGone } from './store.svelte.ts';
  import GotoSheet from './GotoSheet.svelte';
  import NewNotebookSheet from './NewNotebookSheet.svelte';

  // Every sheet in front, each the kit's sheet shown while the state says so: closing it (Cancel, Done or a swipe
  // down) lets it animate away, and it leaves the list once it has gone.
</script>

{#each app.sheets as sheet (sheet)}
  <nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid={'sheet-' + sheet.kind}
    ondidDismiss={() => { sheet.closing = true; sheetGone(sheet); }}>
    {#if sheet.kind === 'goto'}<GotoSheet {sheet} />{:else}<NewNotebookSheet />{/if}
  </nc-sheet>
{/each}
