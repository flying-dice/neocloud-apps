<script>
  import { onMount, untrack } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import Views from 'framework7-svelte/components/views.svelte';
  import { app, start } from './processes.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import ProcessList from './ProcessList.svelte';
  import ProcessDetail from './ProcessDetail.svelte';
  import Confirmation from './Confirmation.svelte';
  import ChoiceMenu from './ChoiceMenu.svelte';

  onMount(start);

  // One Popover per opening of the Sort or Refresh Every menu, kept until it has closed, so a menu dismissed while it
  // opens finishes closing on its own instance.
  let menus = $state([]);
  let openings = 0;
  $effect(() => {
    const menu = app.menu;
    if (menu) untrack(() => { menus.push({ key: ++openings, menu, dismissed: false }); });
  });
  const forget = key => { menus = menus.filter(entry => entry.key !== key); };
</script>

<!-- Framework7's iOS theme, following the device's appearance with the shared control tint. The sidebar is a Panel, docked from
     900 points and a drawer below; the list and the inspector are two views side by side from 700, one at a time below
     (decision 006). Bar titles lead, as on the card. -->
<F7App theme="ios" darkMode="auto"
  navbar={{ iosCenterTitle: false }}>
  <Sidebar />
  <div class="panel-backdrop" data-testid="sidebar-scrim"></div>
  <Views class="processes-columns" data-section={app.section} data-pane={app.section === 'processes' && app.showDetail ? 'detail' : 'list'}
    data-testid="workspace" inert={!!app.confirmation}>
    <ProcessList />
    <ProcessDetail />
  </Views>
  {#each menus as entry (entry.key)}
    <ChoiceMenu {entry} onGone={() => forget(entry.key)} />
  {/each}
  <Confirmation />
</F7App>
