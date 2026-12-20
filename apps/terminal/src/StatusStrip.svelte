<script lang="ts">
  import { attrs } from './attrs.ts';
  import { sentence, type SessionState } from './session.ts';

  /**
   * Starting, connection away, or ended: one sentence on the bar's colour where the typing happens, with the one next
   * step when there is one (decisions/004), and a spinner while the session waits on the host.
   */
  let { state, action, onact }: { state: SessionState; action: string | null; onact: () => void } = $props();
  const waiting = $derived(state.kind === 'starting' || state.kind === 'away');
</script>

<div class="strip" role="status">
  {#if waiting}<nc-activity-indicator-view indicator-style="medium" animating></nc-activity-indicator-view>{/if}
  <span class="sentence">{sentence(state)}</span>
  {#if action}<nc-button {@attach attrs({ configuration: 'bordered' })} title={action} data-testid="next-step" onprimaryActionTriggered={onact}></nc-button>{/if}
</div>

<style>
  /* On the bar's colour, below a hairline, so it reads as the window's chrome, not the output; under the home indicator. */
  .strip { display: flex; align-items: center; gap: 12px; box-sizing: border-box; min-height: calc(56px + var(--nc-safe-area-bottom, env(safe-area-inset-bottom, 0px)));
    padding: 12px 16px calc(12px + var(--nc-safe-area-bottom, env(safe-area-inset-bottom, 0px))); background: light-dark(#f9f9f9, #1c1c1e);
    border-top: 0.5px solid var(--nc-color-separator); }
  .sentence { flex: 1; min-width: 0; font: var(--nc-font-subheadline); color: var(--nc-color-label); }
  nc-button { flex: none; }
</style>
