<script lang="ts">
  import MoreMenu from './MoreMenu.svelte';
  import ProcessRow from './ProcessRow.svelte';
  import FailedNotice from './FailedNotice.svelte';
  import Unavailable from './Unavailable.svelte';
  import { PLACES, intervalTitle, visible } from './model.ts';
  import { app, openProcessById } from './store.svelte.ts';
  import type { ProcessRow as Proc } from './types.ts';

  // The programs, as iPhone Storage lists apps: one row each, its figures at the trailing edge, busiest first; a list of
  // items, so plain and white, edge to edge (rule 10). Search under the bar; ⋯ top right.
  const shown = $derived(visible(app.processes, app.query, app.sort, app.selection));
  const searching = $derived(!!app.query.trim());
</script>

{#snippet row(proc: Proc)}
  <nc-row aria-label={proc.name} current={(!app.compact && app.selection === proc.id) || undefined} data-testid={'process-' + proc.pid}
    onselect={() => openProcessById(proc.id)}>
    <ProcessRow {proc} chevron={app.compact} />
  </nc-row>
{/snippet}

<!-- The prototype's search field sits close under the bar (README: the design over the house look). -->
<nc-screen title={PLACES.processes.title} ground="plain" data-screen="processes" data-testid="processes-list" style="--nc-search-after: -1px">
  <MoreMenu sorting />
  <nc-search placeholder="Search" onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}></nc-search>

  {#if app.phase === 'loading'}
    <div class="centered"><div class="loading" role="progressbar" aria-label="Reading the Machine…">
      <nc-activity-indicator-view animating aria-hidden="true"></nc-activity-indicator-view><span>Reading the Machine…</span>
    </div></div>
  {:else if app.phase === 'unreachable'}
    <Unavailable />
  {:else if !app.processes.length}
    <nc-content-unavailable-view class="fill" image="list.bullet" text="No Processes" secondary-text="This machine didn’t report any running programs."></nc-content-unavailable-view>
  {:else}
    {#if app.stale || shown.open || shown.rows.length}
      <nc-list appearance="plain">
        <!-- A failed reading is said where the readings are, and stays until the next good one (story 013, rule 18). -->
        {#if app.stale}<nc-section><FailedNotice /></nc-section>{/if}
        <!-- The open program stays in view when the search hides it (story 002). -->
        {#if shown.open}<nc-section header="Open">{@render row(shown.open)}</nc-section>{/if}
        {#if shown.rows.length}
          <nc-section header={shown.open ? 'Results' : undefined}>
            {#each shown.rows as proc (proc.id)}{@render row(proc)}{/each}
          </nc-section>
        {/if}
      </nc-list>
    {/if}
    {#if shown.rows.length}
      <!-- As Files counts a folder's items under it: how many, and how often they refresh (stories 001 and 004). -->
      <p class="count">
        <span>{searching ? `${shown.rows.length} of ${app.processes.length} Processes` : `${app.processes.length} Processes`}</span>
        <span>{app.interval ? `Updates ${intervalTitle(app.interval).toLowerCase()}` : 'Refreshing is off'}</span>
      </p>
    {:else if !shown.open}
      <nc-content-unavailable-view class="fill" image="magnifyingglass" text={`No Results for “${app.query.trim()}”`}
        secondary-text="Check the spelling or try a new search."></nc-content-unavailable-view>
    {/if}
  {/if}
</nc-screen>

<style>
  /* In the middle of the space below the search field, as SwiftUI lays an overlay over a List. */
  /* Centred under the bar, as SwiftUI centres an overlay on the whole List (the search field sits over its top). */
  .fill { box-sizing: border-box;
    min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 2 * (52px + 5px) + 37px); }
  .centered { box-sizing: border-box; display: grid; place-items: center;
    min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
  /* SwiftUI's ProgressView with a label: the spinner over the words, in grey. */
  .loading { display: grid; justify-items: center; gap: 8px; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
  /* 23 pt under the last row, as the prototype's footer. */
  .count { display: grid; gap: 2px; margin: 0; padding: 23px 16px 24px; text-align: center; font: var(--nc-font-footnote); line-height: 16px;
    color: var(--nc-color-secondary-label); }
</style>
