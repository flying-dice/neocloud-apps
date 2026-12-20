<script>
  /** The settings list (the prototype's SettingsColumn): each setting opens its own editor (decision 008). */
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import Pane from './Pane.svelte';
  import { itemLink, toggleInput } from './attachments.js';
  import { app, chooseSetting, offered, setLogging } from './dns.svelte.js';
  import { dockerLabel } from './dns.js';

  let server = $derived(app.board.server);
  let rows = $derived([
    { key: 'port', symbol: 'number', title: 'Port', value: String(app.board.settings.port) },
    { key: 'upstream', symbol: 'arrow_up_right_circle', title: 'Upstream Servers',
      value: app.board.upstream.length ? String(app.board.upstream.length) : 'None' },
  ]);
</script>

{#snippet settingRow(row)}
  {@const current = !app.compact && app.setting === row.key}
  <ListItem link="#" title={row.title} after={row.value} class={current ? 'dn-current' : undefined} onClick={() => chooseSetting(row.key)}
    {@attach itemLink({ id: 'setting-row-' + row.key, 'data-testid': 'setting-row-' + row.key,
      'aria-current': current ? 'true' : undefined }, row.value)}>
    {#snippet media()}<Icon f7={row.symbol} aria-hidden="true" />{/snippet}
  </ListItem>
{/snippet}

<Pane title="Settings" contentClass="dn-page">
  <section aria-labelledby="server-settings-title">
    <BlockTitle><h2 id="server-settings-title" class="dn-heading">Server</h2></BlockTitle>
    <List inset strong dividers class="dn-values">
      {#each rows as row (row.key)}{@render settingRow(row)}{/each}
      <ListItem title="Log Every Question">
        {#snippet after()}
          <Toggle class="dn-toggle" checked={app.board.settings.log_every} disabled={app.busy}
            onChange={event => setLogging(event.target)}
            {@attach toggleInput({ label: 'Log Every Question', id: 'log-every', testId: 'log-every' })} />
        {/snippet}
      </ListItem>
    </List>
    <BlockFooter>
      Other machines ask on port {app.board.settings.port}. The upstream servers are asked for every name that is not one of yours.
    </BlockFooter>
  </section>
  {#if offered().has('docker')}
    <section aria-labelledby="docker-settings-title">
      <BlockTitle><h2 id="docker-settings-title" class="dn-heading">Docker</h2></BlockTitle>
      <List inset strong dividers class="dn-values">
        {@render settingRow({ key: 'docker', symbol: 'cube_box', title: 'Docker', value: dockerLabel(server) })}
        <ListItem title="Image" after={server.docker?.image || 'Not Available'} />
      </List>
      <BlockFooter>The server is dnsmasq, in a container this app makes and keeps. It is removed when the server is turned off, and made again when something here changes.</BlockFooter>
    </section>
  {/if}
</Pane>
