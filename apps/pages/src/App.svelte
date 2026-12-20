<script lang="ts">
  import { onMount } from 'svelte';
  import { app, keepUp, load, popped, removeSite, siteById } from './store.svelte.ts';
  import { isFilter } from './model.ts';
  import PlacesScreen from './PlacesScreen.svelte';
  import SitesScreen from './SitesScreen.svelte';
  import SiteScreen from './SiteScreen.svelte';
  import SettingsScreen from './SettingsScreen.svelte';
  import SettingScreen from './SettingScreen.svelte';
  import LogScreen from './LogScreen.svelte';
  import ItemBar from './ItemBar.svelte';
  import SiteSheet from './SiteSheet.svelte';

  // Laid out as iOS 18 Settings (decision 003). On iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, the sites
  // and the open site (or Log, or Settings: decision 007), a shell stack in each of the kit's split view's columns. At
  // rest the places are hidden; the list's sidebar button shows them, and the item's expand button hides the list. On a
  // phone: one stack, the places › a place's sites (or Log, or Settings) › a site (or a setting's page).
  const onpop = (event: CustomEvent<{ screen?: HTMLElement }>) => popped(event.detail?.screen?.dataset.screen);
  const selected = $derived(siteById(app.selected));
  const place = $derived(app.place ?? 'all');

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

  onMount(() => { void load(); return keepUp(); });
</script>

<nc-app data-testid="pages">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="375"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" {onpop}>
        <PlacesScreen />
        {#if app.place === 'log'}
          <LogScreen />
        {:else if app.place === 'settings'}
          <SettingsScreen />
          {#if app.setting}<SettingScreen page={app.setting} />{/if}
        {:else if app.place}
          <SitesScreen place={app.place} />
          {#if selected}<SiteScreen site={selected} />{/if}
        {/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><PlacesScreen /></nc-stack>
      <nc-stack slot="supplementary"><SitesScreen place={isFilter(place) ? place : app.listPlace} /></nc-stack>
      <nc-stack slot="secondary" {onpop}>
        {#if place === 'log'}
          <LogScreen />
        {:else if place === 'settings'}
          <SettingsScreen />
          {#if app.setting}<SettingScreen page={app.setting} />{/if}
        {:else if selected}
          {#key selected.id}<SiteScreen site={selected} />{/key}
        {:else}
          <!-- Add Site sits top right of the rightmost panel, open site or not (STYLE-GUIDE rule 20). -->
          <nc-screen title="" data-screen="none">
            <ItemBar expand={false} />
            <nc-content-unavailable-view image="globe" text="No Site Open"
              secondary-text={app.sites.length ? 'Choose a site from the list.' : 'Sites you add appear here.'}></nc-content-unavailable-view>
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.form}<SiteSheet form={app.form} />{/if}

  {#if app.alert?.kind === 'remove'}
    {@const { id, source } = app.alert}
    <!-- As iOS 18 Contacts asks before deleting: an action sheet on a phone, a popover from the button on iPad, its one
         line saying what happens (story 007). -->
    <nc-alert-controller presented preferred-style="actionSheet" {source}
      title={`“${siteById(id)?.name ?? ''}” is no longer served. Its folder is not touched.`}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) removeSite(id); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'remove') app.alert = null; }}>
      <nc-alert-action title="Remove Site" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={() => (app.alert = null)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
