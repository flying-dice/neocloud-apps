<script lang="ts">
  import { FILTERS } from './model.ts';
  import { app, chooseFilter, countIn } from './store.svelte.ts';

  // The first column: the services by state, as Mail's mailboxes or Notes' folders, in three groups (everything; by
  // state; by how it starts), each with its symbol and how many it holds.
  const groups = [0, 1, 2].map(group => FILTERS.filter(filter => filter.group === group));
  const open = (id: typeof FILTERS[number]['id']) => { chooseFilter(id); app.listOpen = true; };
</script>

<nc-screen title="Filters" data-screen="filters" data-testid="filters">
  <nc-list>
    {#each groups as filters, index (index)}
      <nc-section>
        {#each filters as filter (filter.id)}
          <nc-row text={filter.title} symbol={filter.symbol} value={String(countIn(filter.id))}
            current={(!app.compact && app.filter === filter.id) || undefined}
            data-testid={'filter-' + filter.id} onselect={() => open(filter.id)}></nc-row>
        {/each}
      </nc-section>
    {/each}
  </nc-list>
</nc-screen>
