<script>
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { app, dockerLabel, offered } from './pages.svelte.js';

  let caps = $derived(offered());
</script>

<!-- Settings and Server Log say what this provider offers (decision 013). -->
{#if app.section === 'settings'}
  <section aria-labelledby="docker-title" data-testid="settings">
    <BlockTitle><h2 id="docker-title" class="pg-heading">Docker</h2></BlockTitle>
    <List inset strong dividers class="pg-values">
      <ListItem title="Connected to" after={dockerLabel().replace('Docker · ', '')} />
    </List>
    <BlockFooter>Pages publishes folders under the node’s Pages root, each through its own nginx container on the node’s Docker.</BlockFooter>
  </section>
  <section aria-labelledby="addresses-title">
    <BlockTitle><h2 id="addresses-title" class="pg-heading">Addresses</h2></BlockTitle>
    <List inset strong dividers class="pg-values">
      <ListItem title="Port for hostnames" after={caps.has('hostnames') && app.server?.sharedPort ? String(app.server.sharedPort) : 'None'} />
    </List>
    <BlockFooter>
      {#if caps.has('hostnames')}
        Sites with a hostname are served on this port. Port 80 is left out of their addresses.
      {:else}
        Each site uses a port on the node's loopback interface. Hostnames and a shared port are unavailable with this provider.
      {/if}
    </BlockFooter>
  </section>
{:else}
  <EmptyState glyph="text_alignleft" title="No Log" data-testid="server-log"
    message="Server logs are unavailable in Pages. The node operator can read the log for each site on the server." />
{/if}
