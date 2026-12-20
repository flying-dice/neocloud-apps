<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import AgentTile from '../atoms/AgentTile.svelte';
  import { rowLabel, subtitle as address } from '../../agent.js';
  import { middle } from '../../truncate.js';
  import { itemLink, linkClick } from '../../attachments.js';

  let { agent, current, expanded, onchoose, oninfo } = $props();
</script>

<ListItem link="#" title={agent.name} {@attach linkClick(() => onchoose(agent.id))}
  {@attach itemLink({ id: 'agent-' + agent.id, role: 'button', 'aria-label': rowLabel(agent),
    'aria-current': current ? 'true' : null, 'data-testid': 'agents-row-' + agent.id })}>
  {#snippet media()}<AgentTile {agent} />{/snippet}
  {#snippet subtitle()}<span class="ag-middle" use:middle={address(agent)} data-testid={'agent-address-' + agent.id}></span>{/snippet}
  {#snippet root()}
    <Button type="button" class="ag-info" aria-label={'Info for ' + agent.name} aria-haspopup="dialog"
      aria-expanded={expanded ? 'true' : 'false'} data-testid={'agents-info-' + agent.id}
      onclick={event => oninfo(agent.id, event.currentTarget)}>
      <Icon f7="info_circle" aria-hidden="true" />
    </Button>
  {/snippet}
</ListItem>
