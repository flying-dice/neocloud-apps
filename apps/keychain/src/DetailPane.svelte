<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import CredentialSummary from './components/organisms/CredentialSummary.svelte';
  import Availability from './Availability.svelte';
  import Unavailable from './Unavailable.svelte';
  import { space } from './controls.js';
  import { app, askDelete, can, hidePassword, libraryTitle, openMore, selected, showList, showPassword } from './keychain.svelte.js';

  let ready = $derived(app.status === 'ready');
  let item = $derived(ready ? selected() : undefined);
</script>

<section id="detail-pane" class="kc-pane kc-detail" aria-label={ready ? 'Item' : 'Keychain availability'}
  data-testid="detail-pane" inert={app.libraryOpen}>
  <Page>
    <Navbar class="kc-bar" left={ready && app.compact ? back : undefined} title={noTitle} right={item ? more : undefined} />

    {#if !ready}
      <!-- Below 700 the status continues the All Items pane instead (ItemList). -->
      {#if !app.compact}<Availability />{/if}
    {:else if !item}
      {#if app.items?.length}
        <Unavailable glyph="key" title="No Item Selected" text="Choose an item to see its details." data-testid="detail-empty" />
      {/if}
    {:else}
      <div class="kc-detail-body" data-testid="detail">
        <CredentialSummary {item} result={app.reveal} allowed={can('reveal')} copied={app.copied}
          onShow={showPassword} onHide={hidePassword} />
        {#if can('delete')}
          <section aria-label="Delete">
            <Block class="kc-delete">
              {#if app.removing}
                <p class="kc-asking" role="status" data-testid="deleting"><Preloader size={18} /><span>Deleting…</span></p>
              {:else}
                <Button id="delete-item" type="button" round large tonal color="red" class="kc-delete-button" tabindex="0" data-testid="delete-item"
                  onclick={event => askDelete(event.currentTarget)}>
                  <Icon f7="trash" size={20} aria-hidden="true" /><span>Delete Item</span>
                </Button>
              {/if}
            </Block>
            {#if app.removeError}
              <BlockFooter class="kc-error" role="alert" data-testid="delete-error">{app.removeError}</BlockFooter>
            {/if}
          </section>
        {/if}
      </div>
    {/if}
  </Page>
</section>

{#snippet back()}
  <!-- Below 700 the item covers the list: its way back names the list. -->
  <Link id="detail-back" role="button" tabindex="0" aria-label={'Back to ' + libraryTitle()}
    data-testid="detail-back" onkeydown={space} onclick={() => showList()}>
    <Icon f7="chevron_left" aria-hidden="true" />
    <span class="kc-back-title">{libraryTitle()}</span>
  </Link>
{/snippet}

{#snippet more()}
  <Link id="detail-more" iconOnly role="button" tabindex="0" aria-label="More for item" aria-haspopup="menu"
    aria-expanded={app.more ? 'true' : 'false'} data-testid="detail-more" onkeydown={space} onclick={openMore}>
    <Icon f7="ellipsis" aria-hidden="true" />
  </Link>
{/snippet}

<!-- Framework7 lays out a bar's buttons around its title; the item's name is the heading in the pane's body. -->
{#snippet noTitle()}<span></span>{/snippet}
