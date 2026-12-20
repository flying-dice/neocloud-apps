<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, covered, setPrimaryOpen, showsContainers, start } from './containers.svelte.js';
  import { transients } from './transients.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import Inventory from './Inventory.svelte';
  import ContainerDetail from './ContainerDetail.svelte';
  import RecipeSheet from './RecipeSheet.svelte';
  import CreateSheet from './CreateSheet.svelte';
  import ConnectSheet from './ConnectSheet.svelte';
  import Menu from './Menu.svelte';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Bar titles sit at the leading edge, as on the iPad
     card. The menu and the sheets are the App's direct children, where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}>
  <main id="workspace" class="ct-workspace" class:ct-no-detail={!showsContainers()} class:show-primary={app.primaryOpen}
    class:show-detail={app.showDetail} data-testid="workspace" data-section={app.section} inert={covered()}>
    <Sidebar />
    <Inventory />
    <ContainerDetail />
    <button class="ct-scrim" type="button" aria-label="Close sidebar" tabindex="-1" data-testid="sidebar-scrim"
      onclick={() => setPrimaryOpen(false)}></button>
  </main>
  {#if transients.menu}
    {#key transients.menu.key}<Menu menu={transients.menu} />{/key}
  {/if}
  {#if transients.sheet}
    {#key transients.sheet.key}
      {#if transients.sheet.kind === 'create'}<CreateSheet />
      {:else if transients.sheet.kind === 'connect'}<ConnectSheet />
      {:else}<RecipeSheet />{/if}
    {/key}
  {/if}
</F7App>
