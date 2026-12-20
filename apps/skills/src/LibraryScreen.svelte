<script lang="ts">
  import { inPlace, samePlace, tagCounts } from './model.ts';
  import { app, choosePlace } from './store.svelte.ts';
  import type { Place } from './types.ts';

  // The Library: where the list looks. All Skills, then each tag in use with how many skills carry it, as iOS 18 Files'
  // Browse lists its Locations and then its Tags. On a phone each row steps into its list (a chevron, none left
  // highlighted); in the iPad's places column the open place is highlighted (rule 19).
  const all: Place = { kind: 'all' };
  const total = $derived(app.failed ? 0 : app.skills.filter(skill => inPlace(skill, all)).length);
  const tags = $derived(app.failed ? [] : tagCounts(app.skills));
  const current = (place: Place) => (!app.compact && samePlace(place, app.place)) || undefined;
</script>

{#snippet row(place: Place, text: string, symbol: string, count: number, testid: string)}
  <nc-row {text} {symbol} value={String(count)} accessory={app.compact ? 'chevron' : undefined} current={current(place)}
    aria-label={`${text}, ${count}`} data-testid={testid} onselect={() => choosePlace(place)}></nc-row>
{/snippet}

<nc-screen title="Library" data-screen="library" data-testid="library">
  <nc-list>
    <nc-section>{@render row(all, 'All Skills', 'book', total, 'place-all')}</nc-section>
    <!-- The Tags group shows only while a skill carries a tag. -->
    {#if tags.length}
      <nc-section header="Tags">
        {#each tags as entry (entry.tag)}
          {@render row({ kind: 'tag', tag: entry.tag }, entry.tag, 'tag', entry.count, 'tag-' + entry.tag)}
        {/each}
      </nc-section>
    {/if}
  </nc-list>
</nc-screen>
