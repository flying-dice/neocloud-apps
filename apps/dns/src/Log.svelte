<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import EmptyState from './EmptyState.svelte';
  import Pane from './Pane.svelte';
  import StatusDot from './StatusDot.svelte';
  import { app, offered } from './dns.svelte.js';

  let server = $derived(app.board.server);
  let can = $derived(offered());
</script>

<!-- The prototype's Log: the server container's lines on one island, or why there are none. -->
<Pane title="Log" contentClass="dn-page">
  {#if !can.has('log')}
    <section data-testid="service-status">
      <List inset strong>
        <ListItem title="DNS service unavailable" footer={server.problem}>
          {#snippet media()}<StatusDot tone="gray" />{/snippet}
        </ListItem>
      </List>
      <BlockFooter>Server log entries will appear once a DNS service is connected.</BlockFooter>
    </section>
  {:else if server.docker_reachable === false}
    <EmptyState glyph="cube_box" title="Docker Isn’t Reachable" data-testid="log-status"
      message="The log is read from the server’s container. Connect to Docker from Overview." />
  {:else if app.logLoading}
    <!-- The log's island while its first read is on its way: one placeholder per line. -->
    <section aria-busy="true" aria-labelledby="log-title">
      <BlockTitle><h2 id="log-title" class="dn-heading">Container log</h2></BlockTitle>
      <p class="dn-visually-hidden" role="status" data-testid="log-loading">Loading the log</p>
      <Block inset class="dn-log dn-mono dn-log-loading" aria-hidden="true">
        {#each { length: 6 } as _, index (index)}<span class="skeleton-text">dnsmasq: started, version 2.90 cachesize 150</span>{/each}
      </Block>
    </section>
  {:else if !app.log?.lines}
    <EmptyState glyph="text_alignleft" title="No Log Yet" data-testid="log-status"
      message="The server has no container. It writes here once it is turned on." />
  {:else}
    <section aria-labelledby="log-title">
      <BlockTitle><h2 id="log-title" class="dn-heading">Container log</h2></BlockTitle>
      <Block inset><pre class="dn-log dn-mono" data-testid="log-lines">{app.log.lines.join('\n')}</pre></Block>
      <BlockFooter>
        {app.board.settings.log_every
          ? 'Every question is listed. It updates every 2 seconds while the server runs.'
          : 'Only start-up is listed. Turn on Log Every Question in Settings to see each question. It updates every 2 seconds while the server runs.'}
      </BlockFooter>
    </section>
  {/if}
</Pane>
