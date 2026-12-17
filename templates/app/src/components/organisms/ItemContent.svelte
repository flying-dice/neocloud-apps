<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';

  let { item } = $props();
</script>

<Block class="starter-summary" data-testid="item-summary"><p>{item.summary}</p></Block>
<BlockTitle>Details</BlockTitle>
<List class="starter-details" inset strong dividers data-testid="item-details">
  <ListItem title="Change it in" after={item.file} />
</List>
<Block class="starter-body" data-testid="item-body"><p>{item.detail}</p></Block>

<style>
  p { overflow-wrap: anywhere; }
  :global(.starter-details .item-after) {
    flex-shrink: 1;
    min-width: 0;
    max-width: 60%;
    white-space: normal;
    overflow-wrap: anywhere;
    text-align: end;
  }
</style>
