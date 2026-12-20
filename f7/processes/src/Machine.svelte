<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Progressbar from 'framework7-svelte/components/progressbar.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { app, processes, scope } from './processes.svelte.js';
  import { machineFacts, machineTiles } from './process.js';
  import { glyph } from './icons.js';

  /** This Machine: two usage tiles a row above the facts. As a placeholder, the same boxes in Framework7's skeleton
   *  text while the first reading is on its way. */
  let { placeholder = false } = $props();

  // The placeholder's words are about as long as the reading's; the skeleton draws them as bars.
  const sampleTiles = ['processor', 'memory', 'swap', 'disks'].map(key => [key, 'Usage', 'cpu', '0.0 GB', 0.5, 'of 00 GB']);
  const sampleFacts = [['Load Average', [['1 min', '0.00'], ['5 min', '0.00'], ['15 min', '0.00'], ['Load', '0']]]];
  let tiles = $derived(placeholder ? sampleTiles : machineTiles(app.reading.machine));
  let facts = $derived(placeholder ? sampleFacts : machineFacts(app.reading.machine, processes(), scope()));
  // Test ids, group roles, labels and labelling ids belong to the reading, and the placeholder drops them. The
  // placeholder's aria-hidden keeps the rest, such as its progress bars and headings, out of the accessibility tree.
  const live = attributes => (placeholder ? {} : attributes);
</script>

<div class="processes-machine" {...live({ 'data-testid': 'machine-panel' })} aria-hidden={placeholder ? 'true' : undefined}>
  <div class="processes-tiles">
    {#each tiles as [key, title, symbol, value, fraction, caption] (key)}
      <Block strong inset class="processes-usage" {...live({ role: 'group', 'aria-label': title, 'data-testid': 'machine-' + key })}>
        <h3 class="processes-usage-title"><Icon aria-hidden="true" f7={glyph(symbol)} /><span>{title}</span></h3>
        <strong class="processes-usage-value">{value}</strong>
        {#if fraction !== undefined}
          <Progressbar progress={Math.round(fraction * 1000) / 10} role="progressbar" aria-label={title + ' used'}
            aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(fraction * 100)} />
        {/if}
        {#if caption}<p class="processes-usage-caption">{caption}</p>{/if}
      </Block>
    {/each}
  </div>
  {#each facts as [title, rows] (title)}
    {@const id = 'facts-' + title.toLowerCase().replace(/ /g, '-')}
    <section {...live({ 'aria-labelledby': id })}>
      <BlockTitle {...live({ id })} role="heading" aria-level="3">{title}</BlockTitle>
      <List strong inset dividers class="processes-facts">
        {#each rows as [key, value] (key)}
          <ListItem title={key} after={value} />
        {/each}
      </List>
    </section>
  {/each}
</div>
