<script lang="ts">
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import { FILTERS, app, countIn, openFilter } from './store.svelte.ts';

  // Messages' first column, for chats: the filters in three groups, each with its count.
  const sections = $derived([0, 1, 2].map(group => ({ id: 'group-' + group,
    rows: FILTERS.filter(filter => filter.group === group).map(filter => ({
      id: 'filter-' + filter.id, title: filter.title, symbol: filter.symbol, value: countIn(filter.id),
      selected: !app.compact && (app.filter ?? 'all') === filter.id, testid: 'filter-' + filter.id, onselect: () => openFilter(filter.id),
    })) })));
</script>

<Screen title="Filters" ground="grouped" data-screen="filters" data-testid="filters">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
