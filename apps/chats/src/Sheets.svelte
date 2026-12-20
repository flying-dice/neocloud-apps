<script lang="ts">
  import { app, sheetClosed } from './store.svelte.ts';
  import ComposeSheet from './ComposeSheet.svelte';
  import DetailsSheet from './DetailsSheet.svelte';
  import CardSheet from './CardSheet.svelte';
  import AddSheet from './AddSheet.svelte';
  import CommandsSheet from './CommandsSheet.svelte';

  import type { Sheet as SheetState, SheetKind, SheetOf } from './types.ts';
  import type { Component } from 'svelte';

  // Every sheet in front, bottom first, each the kit's sheet shown while the state says so: closing it (Done, Cancel or a
  // swipe down) lets it animate away, and it leaves the list once it has gone.
  const views: { [K in SheetKind]: Component<{ sheet: SheetOf<K> }> } = { compose: ComposeSheet, details: DetailsSheet, card: CardSheet, add: AddSheet, commands: CommandsSheet };
  /** A sheet's view, given the sheet it shows. */
  const viewOf = (sheet: SheetState) => views[sheet.kind] as Component<{ sheet: SheetState }>;
</script>

{#each app.sheets as sheet (sheet)}
  {@const View = viewOf(sheet)}
  <nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid={'sheet-' + sheet.kind}
    ondidDismiss={() => { sheet.closing = true; sheetClosed(sheet); }}>
    <View {sheet} />
  </nc-sheet>
{/each}
