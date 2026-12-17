<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, goBack, modalOpen, start } from './todos.svelte.js';
  import Lists from './Lists.svelte';
  import Board from './Board.svelte';
  import Detail from './Detail.svelte';
  import Sheet from './Sheet.svelte';
  import Menu from './Menu.svelte';

  onMount(start);

  // The loading status mounts empty and says "Loading" a frame later, so a screen reader hears the change.
  let exposed = $state(false);
  onMount(() => { requestAnimationFrame(() => { exposed = true; }); });
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Escape is the window's (todos.svelte.js). The sheet
     and menus are the App's direct children, where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}
  popover={{ closeOnEscape: false }} popup={{ closeOnEscape: false }}>
  <main inert={modalOpen()} id="todos-workspace" class="td-workspace" class:show-primary={app.pane === 'lists'} class:show-detail={app.pane === 'detail'}
    data-pane={app.pane} data-testid="todos-workspace">
    <Lists />
    <Board />
    <Detail />
    <button class="td-scrim" type="button" tabindex="-1" aria-label="Close lists" data-testid="todos-lists-scrim" onclick={goBack}></button>
  </main>
  <!-- The results of a change, announced here; the panes (any of which can be inert) and their busy placeholders hold
       none. The first read's status sits beside it. -->
  <p class="td-visually-hidden" role="status" id="announcement">{app.announcement}</p>
  <p class="td-visually-hidden" role="status" data-testid="todos-loading-status">{exposed && !app.received && !app.failure ? 'Loading' : ''}</p>
  {#if app.popup}
    {#key app.popup.key}<Sheet popup={app.popup} />{/key}
  {/if}
  {#if app.menu}
    {#key app.menu.key}<Menu menu={app.menu} />{/key}
  {/if}
</F7App>
