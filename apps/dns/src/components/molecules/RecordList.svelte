<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import RecordTile from '../atoms/RecordTile.svelte';
  import { keyOf } from '../../dns.js';
  import { itemLink } from '../../attachments.js';

  let { rows, compact, selected, choose } = $props();
</script>

<List mediaList inset={compact} strong={compact} menuList={!compact} dividers noChevron={!compact} class="dn-names nc-records" id="name-rows" aria-label="Names"
  data-testid="name-rows">
  {#each rows as row (keyOf(row))}
    {@const key = keyOf(row)}
    {@const current = !compact && key === selected}
    <ListItem link="#" chevronCenter title={row.name} selected={current} onClick={() => choose(key)}
      data-testid={'name-record-' + key}
      {@attach itemLink({ id: 'row-' + key, 'data-testid': 'record-row', 'data-record': key,
        'aria-current': current ? 'true' : undefined }, row.subdomains)}>
      {#snippet media()}{#if !compact}<RecordTile {row} />{/if}{/snippet}
      {#snippet subtitle()}<span class="dn-mono">{row.address}</span>{/snippet}
      {#snippet text()}{#if row.subdomains}Also *.{row.name}{/if}{/snippet}
    </ListItem>
  {/each}
</List>
