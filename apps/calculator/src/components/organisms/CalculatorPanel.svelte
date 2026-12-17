<script>
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import CalculationDisplay from '../molecules/CalculationDisplay.svelte';
  import Keypad from '../molecules/Keypad.svelte';
  import { isEntryClear, pendingOp } from '../../calculator.js';

  let { view, inlineTitle, onpress } = $props();
</script>

<main class="stage" data-testid="calculator-panel">
  {#if inlineTitle}<BlockTitle large class="calc-title"><h1>Calculator</h1></BlockTitle>{/if}
  <CalculationDisplay session={view.session} captionText={view.captionText} resultSize={view.resultSize} />
  <Keypad pending={pendingOp(view.session)} entryClear={isEntryClear(view.session)}
    glyph={view.glyph} keyRadius={view.keyRadius} {onpress} />
</main>
