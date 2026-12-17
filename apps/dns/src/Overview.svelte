<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import DockerForm from './DockerForm.svelte';
  import EmptyState from './EmptyState.svelte';
  import Pane from './Pane.svelte';
  import ServerHealth from './components/organisms/ServerHealth.svelte';
  import { itemLink } from './attachments.js';
  import { app, navigate, offered, retryServer, setServer } from './dns.svelte.js';
  import { dockerLabel } from './dns.js';

  let server = $derived(app.board.server);
  let can = $derived(offered());
  let names = $derived(new Set(app.board.records.map(row => row.name)).size);
  let unreachable = $derived(can.has('docker') && server.docker_reachable === false);
  let glance = $derived([
    ['names', '', 'list_bullet', 'Names', String(names)],
    ['settings', 'port', 'number', 'Port', String(app.board.settings.port)],
    ['settings', 'upstream', 'arrow_up_right_circle', 'Upstream Servers', app.board.upstream.length ? String(app.board.upstream.length) : 'None'],
    ...(can.has('docker') ? [['settings', 'docker', 'cube_box', 'Docker', dockerLabel(server)]] : []),
  ]);
</script>

<!-- The prototype's Overview: the server with its switch, why it is not answering with Retry, then At a glance. -->
<Pane title="Overview" contentClass="dn-page">
  {#if unreachable}
    <EmptyState glyph="cube_box" title="Docker Isn’t Reachable" data-testid="docker-status"
      message="The server runs in Docker, and nothing answered. Start Docker, or type the address of another one. Your names and settings are kept." />
    <DockerForm />
  {:else}
    <ServerHealth {server} port={app.board.settings.port} controllable={can.has('control')}
      busy={app.busy} operation={app.serverBusy} error={app.serverError} onToggle={setServer} onRetry={retryServer} />
    <section aria-labelledby="glance-title">
      <BlockTitle><h2 id="glance-title" class="dn-heading">At a glance</h2></BlockTitle>
      <List inset strong dividers class="dn-values">
        {#each glance as [section, setting, symbol, title, value] (title)}
          <ListItem link="#" {title} after={value} onClick={() => navigate(section, setting)}
            {@attach itemLink({ 'data-testid': 'glance-' + title.toLowerCase().replace(' ', '-') }, value)}>
            {#snippet media()}<Icon f7={symbol} aria-hidden="true" />{/snippet}
          </ListItem>
        {/each}
      </List>
      <BlockFooter>
        {server.supported
          ? 'The server is dnsmasq, in a container this app makes and keeps. It is removed when the server is turned off, and made again when something changes. Your names and settings are kept either way.'
          : 'Answering, turning the server on and off, and its log need an operator-installed DNS service adapter on this node.'}
      </BlockFooter>
    </section>
  {/if}
</Pane>
