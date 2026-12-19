<script lang="ts">
  import Sheet from '@neocloud/kit/patterns/Sheet.svelte';
  import { app, sheetClosed } from './store.svelte.ts';
  import ComposeSheet from './ComposeSheet.svelte';
  import DetailsSheet from './DetailsSheet.svelte';
  import CardSheet from './CardSheet.svelte';
  import AddSheet from './AddSheet.svelte';
  import CommandsSheet from './CommandsSheet.svelte';

  import type { Sheet as SheetState, SheetKind, SheetOf } from './types.ts';
  import type { Component } from 'svelte';

  // Every sheet in front, bottom first; each animates away (closing) before it leaves the stack.
  const views: { [K in SheetKind]: Component<{ sheet: SheetOf<K> }> } = { compose: ComposeSheet, details: DetailsSheet, card: CardSheet, add: AddSheet, commands: CommandsSheet };
  /** A sheet's view, given the sheet it shows. */
  const viewOf = (sheet: SheetState) => views[sheet.kind] as Component<{ sheet: SheetState }>;
</script>

{#each app.sheets as sheet (sheet)}
  {@const View = viewOf(sheet)}
  <Sheet open={!sheet.closing} ondismiss={() => (sheet.closing = true)} onclosed={() => sheetClosed(sheet)} data-testid={'sheet-' + sheet.kind}>
    <View {sheet} />
  </Sheet>
{/each}
