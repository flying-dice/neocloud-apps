<script>
  import CalculatorKey from '../src/components/atoms/CalculatorKey.svelte';
  import Keypad from '../src/components/molecules/Keypad.svelte';

  let { key, entryClear = false, pending = null } = $props();
  let last = $state('');
  function onpress(action, argument) {
    last = [action, argument].filter(Boolean).join(' ');
  }
</script>

<div class="calculator preview">
  {#if key}
    <div class="single">
      <CalculatorKey {key} {entryClear} glyph={30} pending={pending === key.arg && key.action === 'op'} {onpress} />
    </div>
  {:else}
    <Keypad {entryClear} {pending} glyph={26} keyRadius={32} {onpress} />
  {/if}
  <output data-testid="key-event">{last}</output>
</div>

<style>
  .preview { --gap: 8px; --keys-h: 322px; --keys-w: min(264px, 100%); padding: 12px; color: var(--calc-ink); }
  .single { --key-radius: 30px; width: 60px; height: 60px; }
</style>
