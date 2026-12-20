<script lang="ts">
  import ServiceRow from './ServiceRow.svelte';
  import { WORK, clock, filterById, summary } from './model.ts';
  import { app, canAdd, choose, openRegister, search, searching, tryAgain, visible } from './store.svelte.ts';

  // The list: the services the filter and search leave, in natural name order, each with its state in words and the
  // manager's detail, then how many are running. A list of things, not places: plain, edge to edge (rule 10).
  const filter = $derived(filterById(app.filter));
  const shown = $derived(visible());
  const label = (s: typeof shown[number]) => {
    const work = app.work[s.label];
    return [s.label, work ? WORK[work] : s.state, s.description].filter(Boolean).join(', ');
  };
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The plain list starts right under the search field, as the prototype's does (the shell takes 10 pt back for a
     grouped list's first section). -->
<nc-screen title={filter.title} ground="plain" data-screen="list" data-testid="list" style="--nc-search-after: 0px">
  {#if app.compact}
    <!-- On iPad New Service sits top right of the rightmost panel (STYLE-GUIDE rule 20). -->
    <nc-bar-item system-item="add" aria-label="New Service" data-testid="new-service" disabled={!canAdd() || undefined}
      onclick={openRegister}></nc-bar-item>
  {/if}
  <nc-search placeholder="Search" text={app.query} onsearch={(event: CustomEvent<{ text: string }>) => search(event.detail.text)}></nc-search>

  {#if app.phase === 'loading'}
    {@render empty({ configuration: 'loading', text: '', 'secondary-text': 'Asking the service manager…' })}
  {:else if app.phase === 'failed'}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Services Didn’t Load', 'secondary-text': 'The machine didn’t answer. Check that it’s connected, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: tryAgain })}
  {:else if app.phase === 'nomanager'}
    <!-- An answer, not an error: there is nothing to retry. -->
    {@render empty({ image: 'server.rack', text: 'No Service Manager', 'secondary-text': app.problem })}
  {:else if !app.services.length}
    {@render empty({ image: 'server.rack', text: 'No Services', 'secondary-text': filterById('all').nothing,
      ...(canAdd() ? { 'button-title': 'Add Service…', 'button-style': 'gray', onbuttonTapped: openRegister } : {}) })}
  {:else if !shown.length && !app.staleSince}
    {#if searching()}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else}
      {@render empty({ image: filter.symbol, text: filter.emptyTitle, 'secondary-text': filter.nothing })}
    {/if}
  {:else}
    <nc-list appearance="plain">
      <nc-section>
        {#if app.staleSince}
          <!-- A failed refresh keeps the last readings, and says how old they are (stories/011). -->
          <nc-row selectable="false" data-testid="stale">
            <span class="stale">
              <nc-image-view image="exclamationmark.triangle.fill" tint-color="systemOrange" aria-hidden="true"></nc-image-view>
              <span>Not updated since {clock(app.staleSince)}. The machine didn’t answer; Services keeps trying.</span>
            </span>
          </nc-row>
        {/if}
        {#each shown as service (service.unit)}
          <nc-row aria-label={label(service)} current={(!app.compact && app.selection === service.label) || undefined}
            data-testid={'service-' + service.label} onselect={() => choose(service.label)}>
            <ServiceRow {service} work={app.work[service.label]} chevron={app.compact} />
          </nc-row>
        {/each}
        {#if shown.length}
          <!-- How many are running, at the end of the list, as Files and Notes count what a list holds. -->
          <nc-row selectable="false" data-testid="summary"><span class="summary">{summary(shown, app.filter)}</span></nc-row>
        {/if}
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* SwiftUI sets a ContentUnavailableView with no actions 10 pt above the middle (measured: 490 pt against 500 with a
     button, iPhone 16 Pro). */
  .centered:not([button-title]) { translate: 0 -10px; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 56px); }
  .summary { display: block; width: 100%; padding: 13px 0; text-align: center; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .stale { display: flex; align-items: center; gap: 8px; padding: 6px 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .stale nc-image-view { flex: none; width: 17px; height: 16px; }
</style>
