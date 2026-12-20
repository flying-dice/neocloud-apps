<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import ContainerState from '../atoms/ContainerState.svelte';
  import { itemLink, namedInput } from '../../attachments.js';
  import { detailLine, isUp, look } from '../../container.js';

  let { rows, compact, switches = false, selection, busy, open, toggle, loading = false } = $props();
</script>

<!-- A container row's lines: its image in mono, then beside the sidebar its state in its tone, then Docker's status and
     the ports. On the phone the state is the pill after the name. A placeholder row draws the same lines in the same
     fonts with its words as bars (one for each line a line takes), so it wraps and lands where the loaded row will with
     any platform's fonts. -->
{#snippet rowLines(record, line, placeholder)}
  {@const { label, tone, badge } = look(record)}
  <span class="ct-line ct-mono"><span class:ct-bar={placeholder}>{record.image || 'Image unavailable'}</span></span>
  {#if !compact}
    <span class="ct-line ct-state" data-tone={tone}>
      <Icon f7={badge} size={12} aria-hidden="true" /><span class:ct-bar={placeholder}>{label}</span>
    </span>
  {/if}
  {#if line}<span class="ct-line ct-wrap"><span class:ct-bar={placeholder}>{line}</span></span>{/if}
{/snippet}
{#if loading}
  <List mediaList inset strong dividers menuList={!compact} class={'nc-records ct-rows ct-placeholder' + (switches ? ' ct-rows--switches' : '')}
    aria-hidden="true">
    {#each rows as record (record.id)}
      <ListItem link="#" chevronCenter {@attach itemLink({ 'data-testid': 'skeleton-row', tabindex: -1 })}>
        {#snippet title()}<span class="ct-bar">{record.name}</span>{/snippet}
        {#snippet media()}<span class="ct-tile skeleton-block"></span>{/snippet}
        {#snippet after()}{#if compact}<ContainerState {record} />{/if}{/snippet}
        {#snippet subtitle()}{@render rowLines(record, detailLine(record), true)}{/snippet}
        {#snippet root()}{#if switches}<span class="ct-trailing ct-switch-block skeleton-block"></span>{/if}{/snippet}
      </ListItem>
    {/each}
  </List>
{:else}
  <List mediaList inset strong dividers menuList={!compact} class={'nc-records ct-rows' + (switches ? ' ct-rows--switches' : '')}
    aria-label="Containers" data-testid="container-list">
    {#each rows as record (record.id)}
      {@const current = !compact && record.id === selection}
      {@const line = detailLine(record)}
      <ListItem link="#" chevronCenter title={record.name} selected={current} onClick={() => open(record.id)}
        {@attach itemLink({ id: 'row-' + record.id, 'data-testid': 'container-row', 'data-container': record.id,
          'aria-current': String(current), 'aria-describedby': undefined }, compact, record.image, line, record.state)}>
        {#snippet media()}<span class="ct-tile"><Icon f7="cube" aria-hidden="true" /></span>{/snippet}
        {#snippet after()}{#if compact}<ContainerState {record} />{/if}{/snippet}
        {#snippet subtitle()}{@render rowLines(record, line, false)}{/snippet}
        {#snippet root()}
          {#if switches}
            {#if busy === record.id}
              <span class="ct-trailing ct-row-busy"><Preloader size={20} data-testid="row-busy" /></span>
            {:else}
              <Toggle class="ct-trailing ct-toggle" checked={isUp(record)} disabled={!!busy} data-testid="row-switch"
                onChange={event => toggle(record, event.target.checked)} {@attach namedInput('Run ' + record.name)} />
            {/if}
          {/if}
        {/snippet}
      </ListItem>
    {/each}
  </List>
{/if}
