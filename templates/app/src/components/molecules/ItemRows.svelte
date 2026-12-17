<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { itemLink } from '../../attachments.js';
  import { itemUrl } from '../../item-url.js';

  let { records, twoPane = false, open, onSelect } = $props();
</script>

<List mediaList menuList={twoPane} noChevron={twoPane} dividers inset={!twoPane} strong
  class="starter-items nc-records" aria-label="Items" data-testid="item-rows">
  {#each records as item (item.id)}
    {@const current = twoPane && open === item.id}
    <ListItem link={itemUrl(item.id)} reloadDetail title={item.title} text={item.summary} selected={current}
      onClick={() => onSelect(item.id)}
      {@attach itemLink({ 'data-item': item.id, 'data-testid': 'item-row', 'aria-current': current ? 'true' : undefined })} />
  {/each}
</List>
