<script lang="ts">
  import ServicePage from './ServicePage.svelte';
  import { app, canAdd, openRegister, serviceByLabel } from './store.svelte.ts';

  // The third column (a pushed screen on a phone): the open service, one removed elsewhere, or, on iPad, nothing chosen.
  const service = $derived(serviceByLabel(app.selection));
  const removed = $derived(!!app.removed && app.removed === app.selection);
  const hint = $derived(app.phase === 'ready' && app.services.length ? 'Choose a service from the list.' : '');
</script>

<nc-screen title={removed || !service ? '' : service.label} data-screen="service" data-testid="service">
  {#if !app.compact}
    <!-- iPad, as iPadOS Notes (rule 19): expand to fill the window, hiding the list, and back; New Service top right of
         the rightmost panel, with or without a service open (rule 20). -->
    {#if service && !removed}
      <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
        aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
    {/if}
    <nc-bar-item system-item="add" aria-label="New Service" data-testid="new-service" disabled={!canAdd() || undefined} onclick={openRegister}></nc-bar-item>
  {/if}
  {#if removed}
    <nc-content-unavailable-view class="centered" image="server.rack" text="Service Removed"
      secondary-text={`“${app.removed}” is not there any more. It was removed outside Services.`}></nc-content-unavailable-view>
  {:else if service}
    {#key service.unit}<ServicePage {service} />{/key}
  {:else}
    <!-- Only a hint where there is a list to choose from: the list itself says why it is empty. -->
    <nc-content-unavailable-view class="centered" image="server.rack" text="No Service Selected" secondary-text={hint}></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* SwiftUI sets a ContentUnavailableView with no actions 10 pt above the middle (measured on the prototype). */
  .centered { translate: 0 -10px; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
