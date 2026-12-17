<script>
  import AppTile from '../src/components/molecules/AppTile.svelte';
  import WindowActions from '../src/components/organisms/WindowActions.svelte';

  let { app, tabStop, isPhone, current } = $props();
  let event = $state('');
</script>

<div class="preview">
  {#if app}
    <AppTile {app} {tabStop} launch={(id, keyboard) => { event = id + (keyboard ? ' keyboard' : ' pointer'); }} />
  {:else}
    <WindowActions {isPhone} {current} title="Notes" choose={action => { event = action; }} />
  {/if}
  <output data-testid="last-action">{event}</output>
</div>

<style>
  .preview { width: min(100%, 280px); margin: auto; padding: 16px; }
</style>
