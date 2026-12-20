<script lang="ts">
  import { onMount } from 'svelte';
  import FiltersScreen from './FiltersScreen.svelte';
  import ListScreen from './ListScreen.svelte';
  import ServiceScreen from './ServiceScreen.svelte';
  import RegisterSheet from './RegisterSheet.svelte';
  import { app, choose, closeRegister, serviceByLabel, start, unregisterOpen } from './store.svelte.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): Filters, the list and the open service, a shell stack in each of the
  // kit's split view's columns. At rest Filters is hidden; the list's sidebar button shows it, and the service's expand
  // button hides the list. On a phone: one stack, Filters › the list › the service, opening on the list. Going back
  // clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'filters') { app.listOpen = false; choose(null); }
    if (shown === 'list') choose(null);
  };
  const open = $derived(!!app.selection && (!!serviceByLabel(app.selection) || app.removed === app.selection));
  const label = $derived(app.selection ?? '');

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once. Expanded, the service has the whole window.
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

  onMount(start);
</script>

<nc-app data-testid="services">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <FiltersScreen />
        {#if app.listOpen}<ListScreen />{/if}
        {#if app.listOpen && open}<ServiceScreen />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><FiltersScreen /></nc-stack>
      <nc-stack slot="supplementary"><ListScreen /></nc-stack>
      <nc-stack slot="secondary"><ServiceScreen /></nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.register}<RegisterSheet />{/if}

  <!-- The prototype's confirmation dialogs, as Contacts asks: action sheets, each choice the whole width. -->
  {#if app.confirm === 'unregister'}
    <nc-alert-controller class="dims" presented preferred-style="actionSheet" title={`Unregister “${label}”?`}
      message="It’s removed from the service manager and no longer starts. The program it ran is kept."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.confirm = null; if (event.detail?.index === 0) void unregisterOpen(); }}
      ondidDismiss={() => (app.confirm = null)}>
      <nc-alert-action title="Unregister" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.confirm === 'discard'}
    <nc-alert-controller class="dims" presented preferred-style="actionSheet" title="Are you sure you want to discard this new service?"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.confirm = null; if (event.detail?.index === 0) closeRegister(); }}
      ondidDismiss={() => (app.confirm = null)}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {/if}

  <!-- A change that didn't work: an alert, as iOS tells what the person must know (rule 18; decisions/003). -->
  {#if app.refusal}
    <nc-alert-controller class="dims" presented preferred-style="alert" title={app.refusal.title} message={app.refusal.message}
      onactionTriggered={() => (app.refusal = null)} ondidDismiss={() => (app.refusal = null)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  /* The dimming behind an alert or action sheet: 20% black in light, 48% in dark, as UIKit's (the prototype, measured:
     #1C1C1E goes to #0F0F10 and white text to 133 in dark). The kit's alert controller dims 20% in both (reported). */
  nc-alert-controller.dims::part(dimming-view) { background: rgba(0, 0, 0, 0.2); }
  @media (prefers-color-scheme: dark) { nc-alert-controller.dims::part(dimming-view) { background: rgba(0, 0, 0, 0.48); } }
</style>
