<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import TouchKeyBar from '../molecules/TouchKeyBar.svelte';

  let { state, message, usable, ctrl, onpress, onRetry, onRestart } = $props();
</script>

<section class="tm-status" data-state={state} data-testid="terminal-status" hidden={state === 'running'}>
  {#if state === 'starting'}<Preloader size={20} aria-hidden="true" />{/if}
  <p class="tm-message" class:tm-error={state === 'failed' || state === 'ended'} role="status"
    data-testid="terminal-message">{message}</p>
  {#if state === 'failed'}
    <Button type="button" id="terminal-retry" class="tm-action" data-testid="terminal-retry" onClick={onRetry}>Try Again</Button>
  {:else if state === 'ended'}
    <Button type="button" id="terminal-restart" class="tm-action" data-testid="terminal-restart" onClick={onRestart}>New Session</Button>
  {/if}
</section>

<TouchKeyBar {usable} {ctrl} {onpress} />
