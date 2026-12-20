<script lang="ts">
  import ServiceTile from './ServiceTile.svelte';
  import { middle } from './middle.ts';
  import { searchArrived } from './relayout.ts';
  import { countLabel, scopeTitle } from './keychain.ts';
  import { app, newItem, open, openItem, ready, scoped, search, searching, visible } from './store.svelte.ts';

  // The items (stories 001, 003): the place's items as Passwords lists them, each with its tile and its service over its
  // account, the search on the page under the bar, and the count closing the list, as Contacts counts its contacts. No
  // chevrons: the whole row opens the item (STYLE-GUIDE rule 11, as Contacts' people).
  const items = $derived(visible());
  const searchable = $derived(ready() && scoped().length > 0);

</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the bar (and the search field), as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" class:below-search={searchable} class:lifted={!attributes['button-title']} {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype's search field sits close under the bar, as Chats' and Assistants' (README: the design over the house look). -->
<nc-screen title={scopeTitle(app.scope)} ground="plain" data-screen="items" data-testid="items" style="--nc-search-after: -1px">
  {#if app.compact && ready()}
    <!-- The primary action, outermost at the trailing edge (rule 4); on iPad it is the item panel's (rule 20). -->
    <nc-bar-item system-item="add" aria-label="Add Item" data-testid="add-item" onclick={newItem}></nc-bar-item>
  {/if}
  {#if searchable}
    <nc-search placeholder="Search" text={app.query} {@attach searchArrived} onsearch={(event: CustomEvent<{ text: string }>) => search(event.detail.text)}></nc-search>
  {/if}

  {#if app.phase.kind === 'opening'}
    <!-- The prototype's ProgressView over a subheadline (the kit's loading state sets its text in body). -->
    <div class="centered opening"><div class="loading" role="progressbar" aria-label="Opening the Keychain">
      <nc-activity-indicator-view animating></nc-activity-indicator-view><span>Opening the Keychain</span>
    </div></div>
  {:else if app.phase.kind === 'unavailable'}
    <!-- An answer, not an error (story 014): the node's own reason, and nothing that needs the keychain. -->
    {@render empty({ image: 'server.rack', text: 'No Keychain', 'secondary-text': app.phase.reason })}
  {:else if app.phase.kind === 'failed'}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Keychain Didn’t Open', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: open })}
  {:else if !items.length}
    {#if searching()}
      {@render empty({ configuration: 'search', image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else}
      <!-- As Passwords' "No Saved Passwords": Add Item in the bar is the one step to the first item (story 001). -->
      {@render empty({ image: 'key', text: 'No Items', 'secondary-text': 'Passwords you keep on this node appear here.' })}
    {/if}
  {:else}
    <nc-list appearance="plain">
      <nc-section>
        {#each items as item (item.id)}
          <!-- Clear, over the plain ground it would paint anyway: an opaque row covers the hairline of the row above it
               where their 66.33 pt edges round to the same pixel (a kit gap, reported). Highlight and selection still paint. -->
          <nc-row cell-background-color="clear" aria-label={`${item.service}, ${item.account}`} current={(!app.compact && app.selection === item.id) || undefined}
            data-testid={'item-' + item.id} onselect={() => openItem(item.id)}>
            <span class="item">
              <ServiceTile service={item.service} />
              <span class="names">
                <span class="service" {@attach middle(item.service)}></span>
                <span class="account" {@attach middle(item.account)}></span>
              </span>
            </span>
          </nc-row>
        {/each}
      </nc-section>
    </nc-list>
    {#if !searching()}
      <p class="count">{countLabel(items.length)}</p>
    {/if}
  {/if}
</nc-screen>

<style>
  /* Measured on the prototype: 66.33 pt rows (199 pixels at 3x), the 32 pt tile 12 pt before the names, the service
     13 pt below the row's top. Set, not left to the text's line boxes, so every row is the same height to the layout
     unit (66.344 is 199 pixels on WebKit's 1/64 pt grid) and every row's hairline draws alike. */
  .item { display: flex; align-items: center; gap: 12px; min-width: 0; width: 100%; box-sizing: border-box; height: 66.344px; }
  .names { display: grid; row-gap: 3px; min-width: 0; flex: 1; }
  .service, .account { overflow: hidden; white-space: nowrap; }
  .service { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .account { font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label); }
  .count { display: grid; place-items: center; height: 44px; margin: 0; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline);
    color: var(--nc-color-secondary-label); }
  .opening { display: grid; place-items: center; }
  .loading { display: grid; justify-items: center; gap: 12px; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline);
    color: var(--nc-color-secondary-label); }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* An empty state without a button sits 12 pt higher than one with, as SwiftUI's ContentUnavailableView does (measured). */
  .centered.lifted { translate: 0 -12px; }
  .centered.below-search { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
</style>
