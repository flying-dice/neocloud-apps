<script lang="ts">
  import { app, retry } from './store.svelte.ts';

  const PLAIN: Record<string, string> = { configuration: 'plain' };
  // Docker can't be reached (story 017): one page with Docker's reason, Try Again, and another Docker (story 018).
</script>

<nc-screen title="Docker" data-screen="unreachable">
  <nc-content-unavailable-view class="centered" image="exclamationmark.triangle" text="Can’t Reach Docker" secondary-text={app.unreachable ?? ''}
    button-title="Try Again" button-style="gray" onbuttonTapped={retry}>
    <!-- The view's own secondary button fires nothing (a shared need): the app's, in its slot. -->
    <nc-button {...PLAIN} class="another" button-size="small" title="Connect to Another Docker…"
      onprimaryActionTriggered={() => (app.sheet = { kind: 'connect', address: app.docker.address ?? '' })}></nc-button>
  </nc-content-unavailable-view>
</nc-screen>

<style>
  /* As SwiftUI sets ContentUnavailableView on a page without search: a little above the middle (measured). */
  .centered { position: relative; top: -3px; box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* 20 pt under Try Again, as the prototype's (the kit's gray button is the taller). */
  .another { margin-top: 9px; }
</style>
