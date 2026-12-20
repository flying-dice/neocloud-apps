<script lang="ts">
  import { onMount } from 'svelte';
  import { app, closeSheet, deleteRecord, newName, poppedTo, records, start } from './store.svelte.ts';
  import { others } from './model.ts';
  import ServerScreen from './ServerScreen.svelte';
  import NamesScreen from './NamesScreen.svelte';
  import NameScreen from './NameScreen.svelte';
  import PageScreen from './PageScreen.svelte';
  import NewNameSheet from './NewNameSheet.svelte';

  // Laid out as iOS 18 Settings, with the names as Notes' list and item (decisions 002 and 005). On a phone: one stack,
  // DNS › Names › a name, and DNS › Log or a setting; it opens on Names. On iPad while Names is chosen: three columns as
  // iPadOS Notes (STYLE-GUIDE rule 19), the DNS page hidden at rest. With the log or a setting open: two columns as
  // iPadOS Settings, the DNS page beside the page.
  type Split = HTMLElement & { isCollapsed?: boolean; displayMode?: string; splitBehavior?: string };
  let split: Split | undefined = $state();
  function columns(element: Split) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    // The sidebar button (the kit's) shows or hides the places: the state follows it.
    const changed = (event: Event) => {
      const mode = (event as CustomEvent<{ displayMode: string }>).detail?.displayMode ?? '';
      if (pages) return;
      app.placesShown = mode.startsWith('two');
      app.expanded = mode === 'secondaryOnly';
    };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    element.addEventListener('willChangeToDisplayMode', changed);
    app.compact = !!element.isCollapsed;
    return () => {
      element.removeEventListener('didCollapse', collapse);
      element.removeEventListener('didExpand', expand);
      element.removeEventListener('willChangeToDisplayMode', changed);
    };
  }
  /** A page of the DNS page's open (iPad): two columns, the DNS page beside it. */
  const pages = $derived(app.open?.kind === 'page');
  $effect(() => {
    if (!split || app.compact) return;
    const places = split.splitBehavior === 'tile' ? 'twoBesideSecondary' : 'twoDisplaceSecondary';
    split.displayMode = pages ? 'oneBesideSecondary' : app.expanded ? 'secondaryOnly' : app.placesShown ? places : 'oneBesideSecondary';
  });

  // Control-Command-S shows or hides the places, as in Notes.
  function keys(event: KeyboardEvent) {
    if (event.ctrlKey && event.metaKey && event.key.toLowerCase() === 's' && !app.compact && !pages) {
      event.preventDefault();
      app.placesShown = !app.placesShown;
    }
  }

  onMount(start);
</script>

<svelte:window onkeydown={keys} />

<nc-app data-testid="dns">
  <nc-split-view-controller split-style={pages && !app.compact ? 'doubleColumn' : 'tripleColumn'} preferred-display-mode="oneBesideSecondary"
    preferred-primary-column-width="320" preferred-supplementary-column-width="375"
    display-mode-button-visibility={pages || app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={(event: CustomEvent<{ screen?: HTMLElement }>) => poppedTo(event.detail?.screen?.dataset.screen)}>
        <ServerScreen wide={false} />
        {#each app.path as route, index (route.kind === 'names' ? 'names' : route.kind + index)}
          {#if route.kind === 'names'}
            <NamesScreen wide={false} />
          {:else if route.kind === 'name'}
            <NameScreen key={route.key} />
          {:else}
            <PageScreen page={route.page} />
          {/if}
        {/each}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><ServerScreen wide={true} /></nc-stack>
      {#if pages && app.open?.kind === 'page'}
        <nc-stack slot="secondary">{#key app.open.page}<PageScreen page={app.open.page} />{/key}</nc-stack>
      {:else}
        <nc-stack slot="supplementary"><NamesScreen wide={true} /></nc-stack>
        <nc-stack slot="secondary">
          {#if app.open?.kind === 'name'}
            {#key app.open.key}<NameScreen key={app.open.key} wide />{/key}
          {:else}
            <nc-screen title="" ground="grouped">
              <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
                aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
              <nc-bar-item system-item="add" aria-label="New Name" data-testid="new-name" onclick={newName}></nc-bar-item>
              <nc-content-unavailable-view class="fill" image="globe" text="No Name Selected"
                secondary-text="Choose a name to see what the server answers for it."></nc-content-unavailable-view>
            </nc-screen>
          {/if}
        </nc-stack>
      {/if}
    {/if}
  </nc-split-view-controller>

  {#if app.draft}<NewNameSheet />{/if}

  {#if app.alert?.kind === 'delete'}
    {@const record = app.alert.record}
    {@const several = others(records(), record).length > 0}
    <!-- Delete, asked first (decision 001): what goes, named, and that machines stop reaching it by that name. -->
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete ${record.name} at ${record.address}?`}
      message={several ? `The server stops answering ${record.name} with this address. Its other addresses stay.`
        : `The server stops answering for ${record.name}. Machines can no longer reach it by this name.`}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) deleteRecord(record); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'delete') app.alert = null; }}>
      <nc-alert-action title={several ? 'Delete This Address' : 'Delete Name'} action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'discard'}
    <!-- Contacts' own words (iOS 18.6): the question as the title, Discard Changes, Keep Editing. -->
    <nc-alert-controller presented preferred-style="actionSheet" title="Are you sure you want to discard this new name?"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.alert = null; if (event.detail?.index === 0) closeSheet(); }}
      ondidDismiss={() => { if (app.alert?.kind === 'discard') app.alert = null; }}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={() => (app.alert = null)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  /* The screen's whole height under the bar, so the view sits in its middle, as SwiftUI centres ContentUnavailableView. */
  .fill { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 24px); }
</style>
