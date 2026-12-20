<script lang="ts">
  import { onMount } from 'svelte';
  import PlacesScreen from './PlacesScreen.svelte';
  import ItemsScreen from './ItemsScreen.svelte';
  import ItemScreen from './ItemScreen.svelte';
  import ItemPanel from './ItemPanel.svelte';
  import NewItemSheet from './NewItemSheet.svelte';
  import { app, closeItem, closeSheet, remove, selected, showPlaces, start } from './store.svelte.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, the items and the item, a shell stack in each of the kit's
  // split view's columns. At rest the places are hidden; the list's sidebar button shows them, and the item's expand
  // button hides the list. On a phone: one stack that opens on All Items, with the places one step back (as Passwords
  // and Contacts open on their list), and the item pushed over the list. Going back clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'places') showPlaces();
    if (shown === 'items') closeItem();
  };
  const item = $derived(selected());

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once. Expanded, the item has the whole window.
  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });
  // Nothing open: nothing to expand.
  $effect(() => { if (!item) app.expanded = false; });

  // The item panel's width: below 240 pt it says what is open in brief (decision 009).
  let narrow = $state(false);
  const measure = (stack: HTMLElement) => {
    const observer = new ResizeObserver(([entry]) => (narrow = entry.contentRect.width > 0 && entry.contentRect.width < 240));
    observer.observe(stack);
    return () => observer.disconnect();
  };

  onMount(start);
</script>

<nc-app data-testid="keychain">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <PlacesScreen />
        {#if app.scope}<ItemsScreen />{/if}
        {#if app.scope && item}
          <nc-screen title="" data-screen="item" data-testid="item">
            {#key item.id}<ItemScreen {item} />{/key}
          </nc-screen>
        {/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><PlacesScreen /></nc-stack>
      <nc-stack slot="supplementary"><ItemsScreen /></nc-stack>
      <nc-stack slot="secondary" {@attach measure}><ItemPanel {narrow} /></nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.sheet}<NewItemSheet />{/if}

  <!-- The prototype's confirmation dialogs: action sheets, each choice the whole width (a popover at its source on iPad). -->
  {#if app.alert?.kind === 'delete' && item}
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${item.service}”?`} source={app.alert.source}
      message={`The password for ${item.account} is deleted from this node’s keychain, for every app that uses it.`}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) void remove(); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'delete') app.alert = null; }}>
      <nc-alert-action title="Delete Item" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'discard'}
    <!-- As Contacts asks when leaving a new contact with something typed (story 008). -->
    <nc-alert-controller presented preferred-style="actionSheet" title="Are you sure you want to discard this new item?" source={app.alert.source}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.alert = null; if (event.detail?.index === 0) closeSheet(); }}
      ondidDismiss={() => (app.alert = null)}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
