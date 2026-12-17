<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import BrokenPage from './BrokenPage.svelte';
  import Detail from './Detail.svelte';
  import ListPane from './ListPane.svelte';
  import Sidebar from './Sidebar.svelte';
  import { copiedWords } from './telemetry.js';
  import { app, setNavigation, start } from './telemetry.svelte.js';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance, in the card's accent. The light tint is set here and the
     dark one (#b3a7ff) in style.css under :root.dark: change both together. Escape is the window's
     (telemetry.svelte.js). Render Error's alert and the Copied notice are the App's direct children, where Framework7
     opens them. -->
<F7App theme="ios" darkMode="auto" dialog={{ closeByBackdropClick: false }}>
  <!-- While Render Error's alert is open, the window behind it is inert, as a modal dialog makes it. -->
  <main id="workspace" class="tl-workspace" class:show-primary={app.navOpen} class:show-detail={app.showDetail}
    inert={app.confirmRender} data-testid="workspace">
    <Sidebar />
    <ListPane />
    <Detail />
    <div class="tl-scrim" aria-hidden="true" data-testid="sidebar-scrim" onclick={() => setNavigation(false)}></div>
  </main>
  <!-- Copy Details' result, announced here; Framework7's toast only shows it (decision 008) -->
  <p class="tl-visually-hidden" role="status" data-testid={app.copy?.ok ? 'copy-status' : undefined}>
    {#if app.copy?.ok}{copiedWords(app.copy)}{/if}
  </p>
  {#if app.broken}<BrokenPage />{/if}
</F7App>
