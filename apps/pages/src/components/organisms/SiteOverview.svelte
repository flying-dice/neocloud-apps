<script>
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Chip from 'framework7-svelte/components/chip.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import SiteTile from '../atoms/SiteTile.svelte';
  import { itemLink } from '../../attachments.js';
  import { addresses, isOn, look } from '../../site.js';

  let { site, server, onNode, problem, skeleton = false } = $props();
  const state = $derived(look(site, problem));
  const options = $derived(skeleton ? site.hostnames.map(text => ({ text, link: true })) : addresses(site, server, onNode));
</script>

<header class="pg-hero" data-testid={skeleton ? 'detail-loading' : undefined}>
  <SiteTile {site} {skeleton} large />
  <div class="pg-hero-text">
    <h3 id={skeleton ? undefined : 'detail-title'} class="pg-hero-title" tabindex="-1"
      data-testid={skeleton ? undefined : 'detail-title'}>{site.name}</h3>
    <Chip data-testid={skeleton ? undefined : 'site-status'} class="pg-pill" data-tone={state.tone}><Icon f7={state.symbol} size={12} aria-hidden="true" /><span>{state.label}</span></Chip>
  </div>
</header>

<section aria-labelledby={skeleton ? undefined : 'addresses-heading'}>
  <BlockTitle><h4 id={skeleton ? undefined : 'addresses-heading'} class="pg-heading">Addresses</h4></BlockTitle>
  <List inset strong dividers noChevron class="pg-values">
    {#each options as address (address.text)}
      {#if address.link}
        <ListItem link={'http://' + address.text + '/'} external target="_blank" title={address.text} class="pg-address"
          {@attach itemLink({ 'data-testid': skeleton ? undefined : 'site-address', rel: 'noopener noreferrer',
            'aria-label': address.text })}>
          {#snippet after()}<Icon f7="arrow_up_right" size={13} aria-hidden="true" />{/snippet}
        </ListItem>
      {:else}
        <ListItem title={address.text} data-testid="site-address" />
      {/if}
    {/each}
  </List>
  {#if !skeleton && !onNode && options.some(address => !address.link)}
    <BlockFooter>Loopback addresses open on the NeoCloud node.</BlockFooter>
  {/if}
  {#if !isOn(site)}<BlockFooter>Addresses work once the site is on.</BlockFooter>{/if}
</section>

<section aria-labelledby={skeleton ? undefined : 'folder-heading'}>
  <BlockTitle><h4 id={skeleton ? undefined : 'folder-heading'} class="pg-heading">Folder</h4></BlockTitle>
  <List inset strong dividers class="pg-values">
    <ListItem>
      {#snippet media()}<Icon f7="folder" size={15} aria-hidden="true" />{/snippet}
      {#snippet title()}<span class="pg-mono">{site.folder}</span>{/snippet}
    </ListItem>
  </List>
</section>
