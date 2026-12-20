<script lang="ts">
  import { KINDS, KIND_IDS, inScope, scopeTitle } from './model.ts';
  import { app, openScope } from './store.svelte.ts';
  import type { Scope } from './types.ts';

  // Contacts' Lists, as one list: all assistants, then one row per kind, each with its count and a chevron. The
  // symbols keep 34 pt, so the titles line up past them.
  const rows = $derived([{ scope: 'all' as Scope, symbol: 'person.3' }, ...KIND_IDS.map(id => ({ scope: id as Scope, symbol: KINDS[id].symbol }))]);
</script>

<nc-screen title="Lists" data-screen="lists" data-testid="lists">
  <nc-list>
    <nc-section>
      {#each rows as row (row.scope)}
        <nc-row text={scopeTitle(row.scope)} symbol={row.symbol} value={String(inScope(app.assistants, row.scope).length)}
          accessory="chevron" image-reserved-width="34" current={(!app.compact && app.scope === row.scope) || undefined}
          data-testid={'scope-' + row.scope} onselect={() => openScope(row.scope)}></nc-row>
      {/each}
    </nc-section>
  </nc-list>
</nc-screen>
