<script>
  import CalculatorKey from '../atoms/CalculatorKey.svelte';
  import { KEYS } from '../../calculator.js';

  // The panel sets --keys-w, --keys-h and --gap for its available space.
  let { pending, entryClear, glyph, keyRadius, onpress } = $props();
</script>

<div class="keys" role="group" aria-label="Keypad" data-testid="calculator-keypad" style:--key-radius="{keyRadius}px">
  {#each KEYS as key (key.testid)}
    <CalculatorKey {key} {glyph} {entryClear} {onpress} pending={key.action === 'op' && key.arg === pending} />
  {/each}
</div>
