<script>
  import RecordList from './components/molecules/RecordList.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import EmptyState from './EmptyState.svelte';
  import Pane from './Pane.svelte';
  import { searchField } from './attachments.js';
  import { app, choose, search, visible } from './dns.svelte.js';
  import { countText } from './dns.js';

  let rows = $derived(visible());
  const placeholders = ['archive.example.test', 'gateway.example.test', 'printer.example.test', 'studio2.example.test',
    'studio10.example.test', 'host.example.test'];
</script>

<!-- The card's list: the round buttons, Names, the count, the search field and the names, a tile, the name, its address
     and what else it answers for on each row. On the phone the rows have chevrons; beside the detail the chosen row has
     the tint's wash. -->
{#snippet searchBar()}
  <!-- Typing and the clear control both reach onInput: Framework7's Input module clears the field with an input and a
       change event. -->
  <CollectionSearch {@attach restoreSearch} placeholder="Search names" autocomplete="off"
    autocapitalize="off" autocorrect="off" spellcheck={false} value={app.query} data-testid="search-names"
    onInput={event => search(event.target.value)} {@attach searchField({ label: 'Search names', maxLength: 254 })} />
{/snippet}

<Pane title="Names" {searchBar}>
  {#if app.board}
    <p id="names-count" class="nc-count" aria-live="polite" data-testid="names-count">{countText(rows)}</p>
  {:else}
    <p class="nc-count skeleton-text" aria-hidden="true">5 names, 6 addresses</p>
  {/if}
  {#if !app.phone}<div class="nc-search-inset">{@render searchBar()}</div>{/if}
  {#if !app.board}
    <!-- The card's rows while the board loads: a tile, the name and its address. -->
    <p class="dn-visually-hidden" role="status" data-testid="names-loading">Loading names</p>
    <div aria-busy="true" inert>
      <List mediaList inset={app.compact} strong={app.compact} menuList={!app.compact} dividers class="dn-names nc-records skeleton-text" aria-hidden="true">
        {#each placeholders as name (name)}
          <ListItem title={name} subtitle="192.0.2.10">
            {#snippet media()}<span class="dn-tile skeleton-block"></span>{/snippet}
          </ListItem>
        {/each}
      </List>
    </div>
  {:else if rows.length}
    <RecordList {rows} compact={app.compact} selected={app.selected} {choose} />
  {:else if app.query.trim()}
    <EmptyState glyph="search" title="No Matching Names" message={'No names match “' + app.query.trim() + '”.'} data-testid="empty" />
  {:else}
    <EmptyState glyph="globe" title="No Names" message="Give a device a name to use instead of its IP address."
      data-testid="empty" />
  {/if}
</Pane>
