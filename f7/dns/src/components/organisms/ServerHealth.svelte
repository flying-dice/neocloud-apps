<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import StatusDot from '../../StatusDot.svelte';
  import { nativeDisabled, toggleInput } from '../../attachments.js';
  import { serverStatus, serverWarning } from '../../dns.js';

  let { server, port, controllable, busy, operation, error, onToggle, onRetry } = $props();
  const status = $derived(serverStatus(server, port, operation));
  const warning = $derived(serverWarning(server, operation));
</script>

<section data-testid="service-status">
  <List inset strong>
    <ListItem title={server.supported ? 'DNS Server' : 'DNS service unavailable'}>
      {#snippet media()}<StatusDot tone={status.tone} />{/snippet}
      {#snippet footer()}<span data-testid="server-status">{server.supported ? status.text : server.problem}</span>{/snippet}
      {#snippet after()}
        {#if controllable}
          <Toggle class="dn-toggle" checked={server.enabled} disabled={busy} onChange={event => onToggle(event.target)}
            {@attach toggleInput({ label: 'DNS Server', testId: 'server-switch' })} />
        {/if}
      {/snippet}
    </ListItem>
  </List>
  {#if error}<BlockFooter class="dn-error" role="alert">{error}</BlockFooter>{/if}
  {#if !server.supported}
    <BlockFooter>Names and settings are saved here and can be edited while the service is unavailable.</BlockFooter>
  {/if}
</section>
{#if warning}
  <div role="group" aria-label="Server warning" data-testid="server-warning">
    <List mediaList inset strong>
      <ListItem title={warning.title} text={warning.reason}>
        {#snippet media()}<Icon f7="exclamationmark_triangle_fill" class="dn-warning-glyph" aria-hidden="true" />{/snippet}
        {#snippet after()}
          {#if controllable}
            <Button type="button" disabled={busy} data-testid="server-retry" onClick={onRetry}
              {@attach nativeDisabled(busy)}><strong>Retry</strong></Button>
          {/if}
        {/snippet}
      </ListItem>
    </List>
  </div>
{/if}
