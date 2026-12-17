<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ProcessTile from '../atoms/ProcessTile.svelte';
  import { cpuHeading, cpuValue, displayName, look, memory, subtitle } from '../../process.js';
  import { rowLink } from '../../elements.js';

  let { rows, heading, selectedId, scope, busiest, compact, selectProcess } = $props();

  const label = row => displayName(row) + ', ' + subtitle(row, scope) + ', ' + cpuValue(row)
    + (cpuHeading([row]) === 'CPU' ? ' CPU' : ' CPU ticks') + ', ' + memory(row.rss_kb) + ' memory' + (row.managed ? ', Managed' : '');
</script>

{#if compact}
  <p class="processes-unit">{heading}</p>
{:else}
  <p class="processes-columns-head" aria-hidden="true"><span>Name</span><span>{heading}</span><span>Memory</span></p>
{/if}
<List strong inset dividers class="processes-rows nc-records" aria-label="Processes" data-testid="process-list">
  {#each rows as row (row.id)}
    {@const selectedRow = !compact && row.id === selectedId}
    <ListItem link noChevron={!compact} title={displayName(row)} footer={compact ? "PID " + row.pid + " · " + memory(row.rss_kb) : subtitle(row, scope)}
      class={selectedRow ? 'processes-row-current' : ''}
      onClick={() => selectProcess(row)}
      {@attach rowLink({ 'aria-label': label(row), 'aria-current': selectedRow ? 'true' : 'false',
        'data-testid': 'process-row', 'data-process-id': row.id })}>
      {#snippet media()}{#if !compact}<ProcessTile symbol={look(row, true).symbol} />{/if}{/snippet}
      {#snippet after()}
        <span class="processes-cpu" data-testid="process-cpu" class:processes-busiest={row.id === busiest}>{cpuValue(row)}</span>
        {#if !compact}<span class="processes-memory" data-testid="process-memory">{memory(row.rss_kb)}</span>{/if}
      {/snippet}
    </ListItem>
  {/each}
</List>
