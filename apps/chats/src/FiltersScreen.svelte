<script lang="ts">
  import { FILTERS, app, countIn, openFilter } from './store.svelte.ts';

  // Messages' first column, for chats: the filters in three groups, each with its count.
  const groups = [0, 1, 2].map(group => FILTERS.filter(filter => filter.group === group));
</script>

<nc-screen title="Filters" data-screen="filters" data-testid="filters">
  <nc-list>
    {#each groups as filters, index (index)}
      <nc-section>
        {#each filters as filter (filter.id)}
          <nc-row text={filter.title} symbol={filter.symbol} value={String(countIn(filter.id))}
            current={(!app.compact && (app.filter ?? 'all') === filter.id) || undefined}
            data-testid={'filter-' + filter.id} onselect={() => openFilter(filter.id)}></nc-row>
        {/each}
      </nc-section>
    {/each}
  </nc-list>
</nc-screen>
