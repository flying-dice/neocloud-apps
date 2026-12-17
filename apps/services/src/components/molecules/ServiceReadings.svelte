<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import ServiceState from '../atoms/ServiceState.svelte';
  import { itemLink } from '../../attachments.js';
  import { autoLabel, automatic, detailLine, look, state } from '../../service.js';

  let { rows, selection, compact, busy, choose } = $props();
</script>

<List mediaList inset strong dividers menuList={!compact} noChevron={!compact} class="sv-services nc-records"
  aria-label="Approved services" data-testid="list">
  {#each rows as record (record.unit)}
    {@const { tone, symbol } = look(record)}
    {@const current = !compact && record.unit === selection}
    <ListItem link="#" title={record.unit} subtitle={record.description || undefined} selected={current}
      onClick={() => choose(record.unit)}
      {@attach itemLink({ id: 'row-' + record.unit, 'data-testid': 'row-' + record.unit,
        'aria-current': String(current) }, record.description, compact, busy, record.ok)}>
      {#snippet media()}{#if !compact}<span class="sv-tile" data-tone={tone}><Icon f7={symbol} aria-hidden="true" /></span>{/if}{/snippet}
      {#snippet after()}
        {#if busy === record.unit}
          <Preloader size={18} />
        {:else if compact}
          <ServiceState {record} />
        {/if}
      {/snippet}
      {#snippet text()}
        <span data-testid="reading" class:sv-secondary-reading={record.ok && compact}>
          {#if !compact}<span class="sv-state" data-tone={tone}>{state(record)}</span>{' · '}{/if}{detailLine(record)}
        </span>
      {/snippet}
      {#snippet footer()}
        {#if record.ok && !compact}
          <span class="sv-start-mode">
            <Icon f7={automatic(record) || record.enabled !== 'manual' ? 'power' : 'hand_point_left'} size={13}
              aria-hidden="true" />{autoLabel(record)}
          </span>
        {/if}
      {/snippet}
    </ListItem>
  {/each}
</List>
