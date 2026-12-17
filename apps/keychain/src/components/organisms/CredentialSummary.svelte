<script>
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import KeyGlyph from '../../KeyGlyph.svelte';
  import { key } from '../../item.js';

  let { item, result, allowed, copied = false, onShow, onHide } = $props();
  const reveal = $derived(allowed && result.key === key(item) ? result : { state: 'hidden' });
</script>

<header class="kc-detail-header">
  <KeyGlyph tile={55} radius={16} size={32} />
  <h2 id="detail-title" tabindex="-1" data-testid="detail-title">{item.service}</h2>
  <p>Saved credential</p>
</header>
<section aria-label="Credential" data-testid="credential-summary">
  <List strong inset dividers class="kc-credential">
    <ListItem title="Account">
      {#snippet after()}<span class="kc-account" data-testid="detail-account">{item.account}</span>{/snippet}
    </ListItem>
    <ListItem title="Password" data-testid="password-row">
      {#snippet after()}
        {#if reveal.state === 'shown'}
          <span class="kc-password" data-testid="password">{reveal.password}</span>
        {:else if reveal.state === 'asking'}
          <span class="kc-asking" role="status" data-testid="password-asking">
            <Preloader size={18} /><span>Asking the keychain…</span>
          </span>
        {:else}
          <span class="kc-masked" role="img" aria-label="Password hidden" data-testid="password-hidden">●●●●●●●●</span>
        {/if}
        {#if allowed && reveal.state !== 'asking'}
          <Button id="password-toggle" type="button" round tonal tabindex="0" class="kc-reveal"
            aria-label={reveal.state === 'shown' ? 'Hide password' : 'Show password'} data-testid="password-toggle"
            onClick={() => reveal.state === 'shown' ? onHide() : onShow()}>
            {reveal.state === 'shown' ? 'Hide' : 'Show'}
          </Button>
        {/if}
      {/snippet}
    </ListItem>
  </List>
  {#if reveal.state === 'failed'}
    <BlockFooter class="kc-error" role="alert" data-testid="password-error">{reveal.error}</BlockFooter>
  {:else if reveal.state === 'asking'}
    <BlockFooter>The keychain may ask you to allow this. Answer it to continue.</BlockFooter>
  {:else if reveal.state === 'shown'}
    <BlockFooter>It is hidden again when you leave this item or close the window.</BlockFooter>
  {/if}
  {#if copied}<BlockFooter role="status" data-testid="copied">Copied</BlockFooter>{/if}
</section>
