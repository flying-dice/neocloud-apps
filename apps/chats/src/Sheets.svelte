<script>
  import Sheet from '@neocloud/uikit/patterns/Sheet.svelte';
  import { app, sheetClosed } from './store.svelte.js';
  import ComposeSheet from './ComposeSheet.svelte';
  import DetailsSheet from './DetailsSheet.svelte';
  import CardSheet from './CardSheet.svelte';
  import AddSheet from './AddSheet.svelte';
  import CommandsSheet from './CommandsSheet.svelte';

  // Every sheet in front, bottom first; each animates away (closing) before it leaves the stack.
  const views = { compose: ComposeSheet, details: DetailsSheet, card: CardSheet, add: AddSheet, commands: CommandsSheet };
</script>

{#each app.sheets as sheet (sheet)}
  {@const View = views[sheet.kind]}
  <Sheet open={!sheet.closing} ondismiss={() => (sheet.closing = true)} onclosed={() => sheetClosed(sheet)} data-testid={'sheet-' + sheet.kind}>
    <View {sheet} />
  </Sheet>
{/each}
