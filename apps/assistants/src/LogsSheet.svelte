<script lang="ts">
  import { app, assistantById, showLogs } from './store.svelte.ts';

  // The assistant's last lines of output from its most recent chat, newest at the bottom, as a console shows them.
  // Shown only while there are logs to show (App.svelte); Done dismisses it, and it leaves once it has gone.
  let presented = $state(true);
  const logs = $derived(app.logs!);
  const name = $derived(assistantById(logs.id)?.name ?? 'Assistant');
</script>

<nc-sheet presented={presented || undefined} modal-presentation-style="formSheet" detents="large" data-testid="logs"
  ondidDismiss={() => (app.logs = null)}>
  <nc-stack>
    <nc-screen title={`${name} Logs`} ground="plain">
      <nc-bar-item system-item="refresh" placement="leading" aria-label="Reload" onclick={() => showLogs(logs.id)}></nc-bar-item>
      <nc-bar-item system-item="done" prominent onclick={() => (presented = false)}></nc-bar-item>
      {#if logs.lines === null}
        <nc-content-unavailable-view configuration="loading" text="Loading Logs"></nc-content-unavailable-view>
      {:else if !logs.lines.length}
        <nc-content-unavailable-view image="text.document" text="No Logs" secondary-text={logs.note || 'The assistant hasn’t written anything yet.'}></nc-content-unavailable-view>
      {:else}
        <pre>{logs.lines.join('\n')}</pre>
      {/if}
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  /* 12 pt monospaced on SwiftUI's 14 pt lines, as the prototype's logs. */
  pre { margin: 0; padding: 12px 16px 24px; overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere;
    font: 12px/14px ui-monospace, Menlo, monospace; color: var(--nc-color-label); }
</style>
