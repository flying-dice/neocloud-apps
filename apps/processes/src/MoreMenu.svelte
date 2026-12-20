<script lang="ts">
  import { INTERVALS, SORTS, intervalTitle, sortTitle } from './model.ts';
  import { app, chooseInterval, chooseSort, refresh } from './store.svelte.ts';

  // ⋯ (rule 4), as Patterns/Menus and iOS 18 Reminders: Refresh Now first, then each view choice a submenu, Sort By and
  // Refresh, showing its current choice as a subtitle and checked inside (decision 009). Refresh Now stands in for pull
  // to refresh, which rule 15 (no overscroll) rules out. This Machine's has no Sort By.
  let { sorting = false }: { sorting?: boolean } = $props();
</script>

<nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
  <nc-action title="Refresh Now" symbol="arrow.clockwise" onselect={refresh}></nc-action>
  {#if sorting}
    <nc-action title="Sort By" subtitle={sortTitle(app.sort)} symbol="arrow.up.arrow.down" single>
      {#each SORTS as sort (sort.id)}
        <nc-action title={sort.title} checked={app.sort === sort.id || undefined} onselect={() => chooseSort(sort.id)}></nc-action>
      {/each}
    </nc-action>
  {/if}
  <nc-action title="Refresh" subtitle={intervalTitle(app.interval)} symbol="timer" single>
    {#each INTERVALS as interval (interval.id)}
      <nc-action title={interval.title} checked={app.interval === interval.id || undefined} onselect={() => chooseInterval(interval.id)}></nc-action>
    {/each}
  </nc-action>
</nc-bar-item>
