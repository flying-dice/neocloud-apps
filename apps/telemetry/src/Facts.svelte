<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';

  /** Key and value rows on an inset island: `rows` is [key, value, mono?][]. Long values wrap rather than clip. */
  let { rows, label, test = undefined } = $props();
</script>

<List strong inset dividers class="tl-facts" aria-label={label} data-testid={test}>
  {#each rows as [key, value, mono] (key)}
    <ListItem title={key}>
      {#snippet after()}<span class:tl-mono={mono}>{value}</span>{/snippet}
    </ListItem>
  {/each}
</List>
