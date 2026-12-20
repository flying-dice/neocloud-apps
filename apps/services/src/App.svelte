<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, setFiltersOpen, start } from './services.svelte.js';
  import Filters from './Filters.svelte';
  import ServiceList from './ServiceList.svelte';
  import ServiceDetail from './ServiceDetail.svelte';
  import Menu from './Menu.svelte';

  onMount(start);
</script>

<!-- Use Framework7's shared blue in both appearances. Menus are direct children of App. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}
  popover={{ closeOnEscape: true }}>
  <main id="workspace" class="sv-workspace" class:sv-loaded={app.inventory} class:show-primary={app.filtersOpen}
    class:show-detail={app.showDetail} data-testid="workspace">
    <Filters />
    <ServiceList />
    <ServiceDetail />
    <button class="sv-scrim" type="button" aria-label="Close filters" tabindex="-1" data-testid="filters-scrim"
      onclick={() => setFiltersOpen(false)}></button>
  </main>
  {#if app.menu}
    {#key app.menu.key}<Menu menu={app.menu} />{/key}
  {/if}
</F7App>
