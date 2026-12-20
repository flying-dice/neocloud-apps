<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import SiteTile from '../atoms/SiteTile.svelte';
  import { itemLink, namedInput } from '../../attachments.js';
  import { isOn, isServed, siteLine } from '../../site.js';

  let { rows, selected, compact, server, problem, canSwitch, locked, choose, setOn } = $props();
</script>

<List mediaList menuList={!compact} inset={compact} strong={compact} dividers={compact}
  class={'pg-sites nc-records' + (canSwitch ? '' : ' pg-sites--read-only')} id="site-list" aria-label="Sites" data-testid="site-list">
  {#each rows as site (site.id)}
    {@const current = !compact && site.id === selected}
    {@const line = siteLine(site, server, problem)}
    <ListItem link="#" chevronCenter title={site.name} selected={current} onClick={() => choose(site.id)}
      data-testid="site-row"
      {@attach itemLink({ id: 'row-' + site.id, 'data-testid': 'open-site', 'aria-current': String(current),
        'aria-describedby': 'site-state-' + site.id }, site.folder, line)}>
      {#snippet media()}<SiteTile {site} />{/snippet}
      {#snippet subtitle()}<span class="pg-line pg-mono">{site.folder}</span>{/snippet}
      {#snippet text()}
        <span class="pg-line" class:pg-address={isServed(site, problem)}>{line}</span>
      {/snippet}
      {#snippet root()}
        {#if canSwitch}
          <span id={'site-state-' + site.id} class="pg-visually-hidden">Site is {isOn(site) ? 'On' : 'Off'}</span>
          <Toggle class="pg-trailing pg-toggle" checked={isOn(site)}
            disabled={locked} data-testid={'site-switch-' + site.id}
            onChange={event => setOn(site, event.target.checked, event.target)}
            {@attach namedInput('Serve ' + site.name)} />
        {:else}
          <!-- Read-only: the state answers a press across 44 px, outside the row's link, so a tap on it opens
               nothing. -->
          <span id={'site-state-' + site.id} class="pg-trailing pg-state" data-testid={'site-state-' + site.id}>
            <span class="pg-visually-hidden">{'Site is '}</span>{isOn(site) ? 'On' : 'Off'}</span>
        {/if}
      {/snippet}
    </ListItem>
  {/each}
</List>
