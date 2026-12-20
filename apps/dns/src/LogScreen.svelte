<script lang="ts">
  import { serverState } from './model.ts';
  import { app, offers } from './store.svelte.ts';

  // The server's own lines, read only and selectable: a page of text on the white ground (STYLE-GUIDE rule 10).
  const state = $derived(app.board ? serverState(app.board.server, app.changing).kind : null);
</script>

<nc-screen title="Log" ground="plain" data-screen="log" data-testid="log">
  {#if state === 'unavailable'}
    <!-- Story 016: told plainly, where the log would be. -->
    <nc-content-unavailable-view class="fill" image="server.rack" text="Not Available on This Host"
      secondary-text="This host can’t run the DNS server, so there’s no log. Your names and settings are kept."></nc-content-unavailable-view>
  {:else if state === 'dockerUnreachable'}
    <nc-content-unavailable-view class="fill" image="shippingbox" text="Docker Can’t Be Reached"
      secondary-text="The log comes from Docker. Your names and settings are kept."></nc-content-unavailable-view>
  {:else if app.board && !offers('log')}
    <nc-content-unavailable-view class="fill" image="doc.text" text="No Log Here"
      secondary-text="This node doesn’t give the server’s log."></nc-content-unavailable-view>
  {:else if app.log && app.log.lines === null}
    <nc-content-unavailable-view class="fill" image="doc.text" text="No Log Yet"
      secondary-text="The server writes here once it’s turned on."></nc-content-unavailable-view>
  {:else if app.log}
    <pre class="log">{app.log.lines?.join('\n')}</pre>
  {:else}
    <nc-content-unavailable-view class="fill" configuration="loading" text="Loading"></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* The screen's whole height under the bar, so the view sits in its middle, as SwiftUI centres ContentUnavailableView. */
  .fill { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 24px); }
  .log { margin: 0; padding: 16px; font: var(--nc-font-footnote); font-family: ui-monospace, 'SF Mono', Menlo, monospace; line-height: 18px;
    color: var(--nc-color-label); white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
</style>
