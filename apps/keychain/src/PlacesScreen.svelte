<script lang="ts">
  import { ALL, type Scope } from './keychain.ts';
  import { middle } from './middle.ts';
  import { app, openScope, places, ready } from './store.svelte.ts';

  // The places (story 002), as Passwords' sidebar lists its categories and Contacts' Lists page lists its lists: All
  // Items, then each account in use, each with its symbol, a count in grey and a chevron (STYLE-GUIDE rules 10, 11).
  // Drawn in the row, not with the row's own text: a long account name stays on one line, shortened in its middle where
  // names differ least, with its count beside it (the row's text wraps, pushing the count under it).
  const current = (scope: Scope) => !app.compact && (scope.kind === 'all' ? app.scope?.kind === 'all'
    : app.scope?.kind === 'account' && app.scope.name === scope.name);
</script>

{#snippet place(scope: Scope, name: string, symbol: string, count: number | null, testid: string)}
  <nc-row accessory="chevron" aria-label={count === null ? name : `${name}, ${count}`} current={current(scope) || undefined}
    data-testid={testid} onselect={() => openScope(scope)}>
    <span class="place">
      <span class="symbol"><nc-image-view image={symbol} point-size="17" tint-color="tintColor" aria-hidden="true"></nc-image-view></span>
      <span class="name" {@attach middle(name)}></span>
      {#if count !== null}<span class="count">{count}</span>{/if}
    </span>
  </nc-row>
{/snippet}

<nc-screen title="Keychain" data-screen="places" data-testid="places">
  <nc-list>
    <nc-section>
      {@render place(ALL, 'All Items', 'key.fill', ready() ? app.items.length : null, 'all-items')}
    </nc-section>
    {#if ready() && places().length}
      <nc-section header="Accounts">
        {#each places() as account (account.name)}
          {@render place({ kind: 'account', name: account.name }, account.name, 'person.crop.circle', account.count, 'account-' + account.name)}
        {/each}
      </nc-section>
    {/if}
  </nc-list>
</nc-screen>

<style>
  /* Measured on the prototype: the symbol centred in 34 pt, the name 12 pt after it, the count in grey before the chevron. */
  .place { display: flex; align-items: center; width: 100%; min-width: 0; min-height: 44px; }
  .symbol { flex: none; display: grid; place-items: center; width: 34px; margin-inline-end: 12px; }
  .name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .count { flex: none; margin-inline-start: 4px; font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-secondary-label); }
</style>
