<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, setPrimaryOpen, sheet, start } from './pages.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import SiteList from './SiteList.svelte';
  import SiteDetail from './SiteDetail.svelte';
  import SiteSheet from './SiteSheet.svelte';
  import Menu from './Menu.svelte';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Bar titles sit at the leading edge, as on the iPad
     card; the phone's list bar centres its own (SiteList.svelte). The menu and the sheet are the App's direct children,
     where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}>
  <main id="pages" class="pg-workspace" class:pg-no-detail={app.section !== 'sites'} class:show-primary={app.primaryOpen}
    class:show-detail={app.showDetail} data-section={app.section} data-testid="workspace" inert={Boolean(sheet.open) || app.asking}>
    <Sidebar />
    <SiteList />
    <SiteDetail />
    <button class="pg-scrim" type="button" aria-label="Close sidebar" tabindex="-1" data-testid="sidebar-scrim"
      onclick={() => setPrimaryOpen(false, true)}></button>
  </main>
  {#if app.menu}
    {#key app.menu.key}<Menu menu={app.menu} />{/key}
  {/if}
  {#if sheet.open}
    {#key sheet.open.key}<SiteSheet opening={sheet.open} />{/key}
  {/if}
  <!-- The result of a change (a site added, saved or removed), for screen readers. -->
  <p class="pg-visually-hidden" role="status" aria-live="polite" data-testid="announcement">{app.announcement}</p>
</F7App>
