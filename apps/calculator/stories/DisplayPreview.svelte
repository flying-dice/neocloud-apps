<script>
  import CalculationDisplay from '../src/components/molecules/CalculationDisplay.svelte';

  let { session, resultSize } = $props();
</script>

<div class="calculator calc preview">
  <CalculationDisplay {session} {resultSize} captionText="" />
</div>

<style>
  .preview { --keys-w: 100%; height: 160px; }
</style>
