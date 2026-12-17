<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import AddSheet from './AddSheet.svelte';
  import EmptyState from './EmptyState.svelte';
  import Log from './Log.svelte';
  import NameDetail from './NameDetail.svelte';
  import Names from './Names.svelte';
  import Overview from './Overview.svelte';
  import Pane from './Pane.svelte';
  import SettingDetail from './SettingDetail.svelte';
  import Settings from './Settings.svelte';
  import Sidebar from './Sidebar.svelte';
  import { app, current, openBoard, setNavigation, sheet, start, undoDelete } from './dns.svelte.js';

  onMount(start);
  const twoTier = () => ['names', 'settings'].includes(app.section);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     The sheet and the question are the
     App's direct children, where Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto">
  <!-- While the board loads, the window keeps its loaded layout: the sidebar, the Names list's skeleton and the detail
       pane; a failed read is the one state without them. -->
  <main id="workspace" class="dn-workspace" class:dn-no-sidebar={!!app.problem}
    class:dn-no-detail={app.board ? !twoTier() : !!app.problem} class:show-primary={app.navOpen}
    class:show-detail={app.section === 'names' ? !!current() : app.section === 'settings' && !!app.setting}
    data-testid="workspace" inert={Boolean(sheet.open) || app.asking}>
    <Sidebar />
    <section id="primary" class="dn-pane dn-list" data-section={app.section} aria-labelledby="primary-title"
      data-testid="inventory" inert={app.navOpen}>
      {#if !app.board && app.problem}
        <Pane title="DNS" navigation={false}>
          <EmptyState glyph="exclamationmark_triangle" role="status" data-testid="board-status" title="Names Didn’t Load"
            message={app.problem} actionLabel="Retry" actionName="retry-board" onAction={openBoard} />
        </Pane>
      {:else if app.section === 'names'}
        <Names />
      {:else if app.section === 'overview'}
        <Overview />
      {:else if app.section === 'log'}
        <Log />
      {:else}
        <Settings />
      {/if}
    </section>
    {#if app.section === 'names' && !app.problem}
      <NameDetail />
    {:else if app.section === 'settings' && app.board}
      <SettingDetail />
    {/if}
    <button class="dn-scrim" type="button" aria-label="Close DNS navigation" tabindex="-1" data-testid="sidebar-scrim"
      onclick={() => setNavigation(false)}></button>
  </main>
  {#if sheet.open}
    {#key sheet.open.key}<AddSheet opening={sheet.open} />{/key}
  {/if}
  <div class="dn-feedback" role="status" aria-live="polite">
    {#if app.toast}
      <p class="dn-toast" data-testid="toast">
        <Icon f7="checkmark_circle_fill" class="dn-toast-glyph" aria-hidden="true" />
        <span>{app.toast}</span>
        {#if app.undo}
          <Button small type="button" data-action="undo" data-testid="undo-delete" onClick={undoDelete}>Undo</Button>
        {/if}
      </p>
    {/if}
  </div>
</F7App>
