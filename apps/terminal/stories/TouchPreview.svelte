<script>
  import TouchKey from '../src/components/atoms/TouchKey.svelte';
  import TouchKeyBar from '../src/components/molecules/TouchKeyBar.svelte';

  let { item, held = false, usable = true } = $props();
  let ctrl = $state(false);
  $effect(() => { ctrl = held; });
  let last = $state('');
  function onpress(key) {
    last = key;
    ctrl = key === 'ctrl' && !ctrl;
  }
</script>

<div class="preview">
  {#if item}
    <TouchKey {item} {ctrl} {onpress} />
  {:else}
    <input aria-label="Terminal input" data-testid="input-probe" />
    <TouchKeyBar {usable} {ctrl} {onpress} />
  {/if}
  <output data-testid="last-key">{last}</output>
</div>

<style>
  input { display: block; margin-bottom: 12px; }
</style>
