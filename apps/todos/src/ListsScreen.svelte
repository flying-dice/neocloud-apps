<script lang="ts">
  import TileLabel from './TileLabel.svelte';
  import TodoRow from './TodoRow.svelte';
  import { app, newList, newTodo, openPlace, openTodoById } from './store.svelte.ts';
  import { SMART, placeColour, placeSymbol, placeTitle, search, systemColour, todosIn, type Place } from './todos.ts';

  // The overview (story 001, decision 007): the five gatherings, then My Lists, each a white row in a rounded group on
  // the grey ground with its symbol on a tile of its colour, its name, its count and (on a phone) a chevron (STYLE-GUIDE
  // rules 10, 11, 19). Search sits on the page under the bar and finds open todos across every list (story 014).
  const ready = $derived(app.phase === 'ready');
  const results = $derived(search(app.board, app.query));
  const searching = $derived(!!app.query.trim());
  const count = (place: Place) => todosIn(app.board, place, app.now).length;
  // On iPad the open place is highlighted; on a phone the row pushes the list, with its chevron.
  const current = (place: Place) => (!app.compact && app.place === place) || undefined;
  const choose = (place: Place) => openPlace(place);
</script>

{#snippet place(place: Place, testid: string)}
  {@const title = placeTitle(app.board, place)}
  <nc-row accessory={app.compact ? 'chevron' : 'none'} aria-label={ready ? `${title}, ${count(place)}` : title} current={current(place)}
    data-testid={testid} onselect={() => choose(place)}>
    <TileLabel symbol={placeSymbol(place)} colour={placeColour(app.board, place)} text={title} value={ready ? String(count(place)) : null} />
  </nc-row>
{/snippet}

<nc-screen title="Lists" data-screen="lists" data-testid="lists">
  {#if app.compact}
    <!-- The primary action, outermost (rule 4); on iPad it is top right of the todo's panel (rule 20). -->
    <nc-bar-item system-item="add" aria-label="New Todo" data-testid="new-todo" disabled={!ready || !app.board.lists.length || undefined}
      onclick={newTodo}></nc-bar-item>
  {/if}
  <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="lists-more">
    <nc-action title="Add List" symbol="plus.circle" onselect={newList}></nc-action>
  </nc-bar-item>
  <nc-search placeholder="Search" text={app.query} onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}></nc-search>

  {#if !searching}
    <nc-list>
      <!-- The first group sits 16 pt under the search field, as Reminders' (README: the design over the house look). -->
      <nc-section style="--nc-m-list-grouped-section-spacing: 16px">
        {#each SMART as smart (smart)}{@render place(smart, 'smart-' + smart)}{/each}
      </nc-section>
      {#if app.board.lists.length}
        <nc-section header="My Lists">
          {#each app.board.lists as list (list.id)}{@render place(list.id, 'list-' + list.id)}{/each}
        </nc-section>
      {/if}
    </nc-list>
  {:else if results.length}
    <!-- Each todo found, under its list's name in its colour, can be ticked off or opened from here. -->
    <nc-list class="results">
      {#each results as found (found.list.id)}
        <nc-section>
          <div slot="header">
            <nc-list-content-view configuration="groupedHeader" text={found.list.name} text-color={systemColour(found.list.colour)}></nc-list-content-view>
          </div>
          {#each found.todos as todo (todo.id)}
            <TodoRow {todo} showList={false} searchResult onopen={() => { openPlace(found.list.id); openTodoById(todo.id); }} />
          {/each}
        </nc-section>
      {/each}
    </nc-list>
  {:else}
    <nc-content-unavailable-view class="centered" configuration="search" image="magnifyingglass" text={`No Results for “${app.query.trim()}”`}
      secondary-text="Check the spelling or try a new search."></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* The first list's name 10 pt under the search field, as the prototype's. */
  .results { margin-top: 16px; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 57px); }
</style>
