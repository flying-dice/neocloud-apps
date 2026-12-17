<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, modalOpen, setLibrary, start } from './projects.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import Workspace from './Workspace.svelte';
  import Menu from './Menu.svelte';
  import Editor from './Editor.svelte';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Bar titles sit at the leading edge, as on the iPad
     card. Escape is the workspace's (projects.svelte.js): a dirty form asks before it closes. The menus and the sheet are
     the App's direct children, where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}
  popover={{ closeOnEscape: false }} popup={{ closeOnEscape: false, closeByBackdropClick: false }}>
  <main inert={modalOpen()} id="app" class="pj-workspace" class:show-primary={app.sidebarOpen} data-testid="workspace">
    <Sidebar />
    <Workspace />
    <div class="pj-scrim" aria-hidden="true" data-testid="sidebar-scrim" onclick={() => setLibrary(false)}></div>
  </main>
  <!-- The results of a move, save or delete, announced here; Framework7's toast only shows them -->
  <p class="pj-visually-hidden" role="status" data-testid="announcer">{app.announcement}</p>
  {#if app.menu}
    {#key app.menu.key}<Menu menu={app.menu} />{/key}
  {/if}
  {#if app.sheet}
    {#key app.sheet.key}<Editor sheet={app.sheet} />{/key}
  {/if}
</F7App>
