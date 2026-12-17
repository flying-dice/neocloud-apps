<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import KeyGlyph from '../../KeyGlyph.svelte';
  import IdentityLabel from '../atoms/IdentityLabel.svelte';
  import { key } from '../../item.js';
  import { row } from '../../controls.js';

  let { rows, title, compact, selection, choose } = $props();
</script>

<List menuList={!compact} inset={compact} strong={compact} mediaList dividers class="kc-item-list nc-records" aria-label={title} data-testid="list">
  {#each rows as item (key(item))}
    {@const id = key(item)}
    <ListItem link="#" chevronCenter selected={!compact && id === selection}
      {@attach row({
        id: 'item-' + id,
        'aria-current': !compact && id === selection,
        'aria-label': item.service + ', account ' + item.account,
        'data-testid': 'item-' + item.service + '/' + item.account,
      }, () => choose(item))}>
      {#snippet media()}<KeyGlyph tile={compact ? 0 : 38} upright={compact} radius={11} size={22} outline />{/snippet}
      {#snippet title()}<IdentityLabel text={item.service} />{/snippet}
      {#snippet subtitle()}<IdentityLabel text={item.account} />{/snippet}
    </ListItem>
  {/each}
</List>
