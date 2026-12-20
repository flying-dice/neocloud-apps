<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import KeyGlyph from './KeyGlyph.svelte';
  import { app, check } from './keychain.svelte.js';
</script>

<!-- The availability check (story 014): checking, unavailable with the host's reason, or a failed check with Retry. -->
<Block class="kc-availability" data-testid="availability">
  <KeyGlyph tile={55} radius={16} size={30} />
  <div data-testid="availability-status" role="status" aria-live="polite" aria-atomic="true">
    {#if app.status === 'checking'}
      <h2 class="kc-headline" data-testid="availability-opening">
        Checking Keychain… <Preloader size={18} aria-hidden="true" />
      </h2>
    {:else if app.status === 'unavailable'}
      <div id="availability-unavailable" tabindex="-1" data-testid="availability-unavailable">
        <h2 class="kc-headline">Keychain unavailable</h2>
        <p class="kc-footnote" data-testid="availability-reason">{app.reason}</p>
      </div>
    {:else if app.status === 'failed'}
      <div data-testid="availability-error">
        <h2 class="kc-headline">Couldn’t check Keychain</h2>
        <p class="kc-footnote">Check your connection to this node and try again.</p>
      </div>
    {/if}
  </div>
  {#if app.retryShown}
    <Button id="availability-retry" type="button" large tonal tabindex="0"
      aria-disabled={app.checking ? 'true' : undefined} data-testid="availability-retry" onclick={() => check()}>Retry</Button>
  {/if}
</Block>
