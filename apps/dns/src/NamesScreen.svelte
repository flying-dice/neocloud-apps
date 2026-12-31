<script lang="ts">
  import { countText, keyOf, problemOf, serverState, subtitle } from './model.ts';
  import { app, askDelete, choose, load, newName, records, showPlaces, shown } from './store.svelte.ts';
  import ProblemRow from './ProblemRow.svelte';
  import RowLabel from './RowLabel.svelte';
  import type { Problem } from './types.ts';

  // Names: every name the server answers for, one row per name and address, as Contacts lists people: a plain list
  // under the page's search field, each row its name over its address in grey, the count at the foot of the list.
  // `wide`: the iPad's middle column, beside the open name, where New Name sits top right of that panel (rule 20) and
  // rows carry no chevron.
  let { wide }: { wide: boolean } = $props();

  const list = $derived(shown());
  /** Where no server can run, the names are only kept: said here too, since the app opens here (story 016). */
  const NOT_SERVED: Problem = { title: 'Names Aren’t Served Here', reason: 'This host can’t run the server. Names are only kept.', note: null, choosesDocker: false };
  const server = $derived(app.board ? serverState(app.board.server, app.changing) : null);
  const problem = $derived(!app.board || !server ? null : server.kind === 'unavailable' ? NOT_SERVED : problemOf(server, app.board.server));
  const openKey = $derived(app.open?.kind === 'name' ? app.open.key : null);
  /** Each record's place in the whole list, for its test id (the prototype's sample ids count from 1 in this order). */
  const position = (key: string) => records().findIndex(record => keyOf(record) === key) + 1;
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class={app.failed ? 'centered bare' : app.query.trim() ? 'centered search' : 'centered'} {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype keeps the list 10 pt below the search field, as Contacts does (README: the design over the house look). -->
<nc-screen title="Names" ground="plain" data-screen="names" data-testid="names" style="--nc-search-after: 0px">
  {#if !wide}
    <nc-bar-item system-item="add" aria-label="New Name" data-testid="new-name" onclick={newName}></nc-bar-item>
  {/if}
  {#if !app.failed}
    <nc-search placeholder="Search" text={app.query} onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}></nc-search>
  {/if}
  {#if app.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Names Didn’t Load',
      'secondary-text': 'The node didn’t answer. Check your connection, then try again.', 'button-title': 'Try Again', 'button-style': 'gray',
      onbuttonTapped: load })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Names' })}
  {:else}
    {#if list.length || (problem && !(wide && app.placesShown))}
      <nc-list appearance="plain">
        <nc-section>
          <!-- The server's problem where the person is (story 006, proposed in decision 006): the DNS page's words, at the
               top of the list, as iOS 18 Settings puts what needs attention first. Not while the iPad's places are out. -->
          {#if problem && !(wide && app.placesShown)}
            <ProblemRow {problem} onselect={showPlaces} />
          {/if}
          {#each list as record (keyOf(record))}
            {@const key = keyOf(record)}
            <nc-row accessory={wide ? undefined : 'chevron'} aria-label={`${record.name}, ${subtitle(record)}`}
              current={(wide && openKey === key) || undefined} data-testid={'name-' + position(key)} onselect={() => choose(key)}>
              <RowLabel title={record.name} subtitle={subtitle(record)} inset={12} />
              <!-- A swipe's Delete asks first, as the detail's does (decision 001). -->
              <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => askDelete(record)}></nc-action>
            </nc-row>
          {/each}
        </nc-section>
      </nc-list>
    {/if}
    {#if list.length}
      <!-- The count, as Contacts gives its own at the foot of the list: what is shown, counted (stories 003, 014). -->
      <p class="count">{countText(list)}</p>
    {:else if app.query.trim()}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else}
      {@render empty({ image: 'globe', text: 'No Names',
        'secondary-text': 'A name lets your other machines reach a machine by name, like nas.home, instead of by its address.',
        'button-title': 'Add Name', 'button-style': 'gray', onbuttonTapped: newName })}
    {/if}
  {/if}
</nc-screen>

<style>
  .count { margin: 0; height: 44px; line-height: 44px; text-align: center; font: var(--nc-font-subheadline); line-height: 44px;
    color: var(--nc-color-secondary-label); }
  /* The space below the search field, less the field's own (56 pt with its margins). */
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 56px); }
  /* SwiftUI's search preset sits 11 pt higher in the same space (measured on the prototype: search-none against empty). */
  .centered.search { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 78px); }
  .centered.bare { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
