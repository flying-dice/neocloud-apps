<script>
  import AppGrid from '../src/components/organisms/AppGrid.svelte';
  let { shown } = $props();
  let result = $state('');
  const launch = (id, keyboard) => { result = id + (keyboard ? ' keyboard' : ' pointer'); };
</script>

<div class="preview">
  <AppGrid {shown} query="" keepSearch={() => {}} {launch} />
  <output data-testid="grid-launch">{result}</output>
</div>

<style>
  .preview { max-width: 720px; margin: auto; padding: 24px; background: #353549; color: #fff; }
  output { display: block; text-align: center; margin-top: 12px; }
</style>
