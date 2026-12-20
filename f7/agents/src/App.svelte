<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, start } from './agents.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import Detail from './Detail.svelte';
  import Sheet from './Sheet.svelte';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Escape is the window's (agents.svelte.js). The sheet
     is the App's direct child, where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}
  popup={{ closeOnEscape: false }} dialog={{ closeByBackdropClick: false }}>
  <!-- While the sheet or an alert is open the window behind it is inert, as a modal dialog makes it. A sheet sliding
       away no longer counts. -->
  <main id="workspace" class="ag-workspace" class:show-detail={app.showDetail} inert={!!(app.info || app.editor || app.confirm)}
    data-testid="agents-workspace">
    <Sidebar />
    <Detail />
  </main>
  {#if app.popup}
    {#key app.popup.key}<Sheet popup={app.popup} />{/key}
  {/if}
  <div class="ag-visually-hidden" role="status">{app.announcement}</div>
</F7App>
