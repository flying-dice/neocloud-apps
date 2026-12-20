<script lang="ts">
  import { onMount } from 'svelte';
  import { app, load, openPlace, watch } from './store.svelte.ts';
  import PlacesScreen from './PlacesScreen.svelte';
  import PlaceScreen from './PlaceScreen.svelte';
  import ItemScreen from './ItemScreen.svelte';
  import TextScreen from './TextScreen.svelte';
  import EmptyItem from './EmptyItem.svelte';
  import UnreachableScreen from './UnreachableScreen.svelte';
  import Sheets from './Sheets.svelte';
  import Alerts from './Alerts.svelte';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, the place's list and the item, a shell stack in each of the
  // kit's split view's columns. At rest the places are hidden; the list's sidebar button shows them, and the item's
  // expand button hides the list. On a phone: one stack, opening on All Containers with the places one step back (as
  // Files opens in a location), then the item and its logs. Going back clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'places') openPlace(null);
    if (shown === 'place') { app.selection = null; app.page = null; }
    if (shown === 'item') app.page = null;
  };

  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => { app.compact = false; if (!app.place) app.place = 'all'; };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  onMount(() => { load(); return watch(); });
</script>

<nc-app data-testid="containers">
  {#if app.unreachable !== null}
    <!-- Docker can't be reached: one page, nothing pretending to work (story 017). -->
    <nc-stack><UnreachableScreen /></nc-stack>
  {:else}
    <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
      preferred-primary-column-width="320" preferred-supplementary-column-width="380"
      display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
      {#if app.compact}
        <nc-stack slot="compact" onpop={popped}>
          <PlacesScreen />
          {#if app.place}<PlaceScreen />{/if}
          {#if app.place && app.selection}{#key app.selection.kind + app.selection.id}<ItemScreen />{/key}{/if}
          {#if app.place && app.selection && app.page}<TextScreen />{/if}
        </nc-stack>
      {:else}
        <nc-stack slot="primary"><PlacesScreen /></nc-stack>
        <nc-stack slot="supplementary"><PlaceScreen /></nc-stack>
        <nc-stack slot="secondary" onpop={popped}>
          {#if app.selection}
            {#key app.selection.kind + app.selection.id}<ItemScreen />{/key}
            {#if app.page}<TextScreen />{/if}
          {:else}
            <EmptyItem />
          {/if}
        </nc-stack>
      {/if}
    </nc-split-view-controller>
  {/if}

  <Sheets />
  <Alerts />
</nc-app>
