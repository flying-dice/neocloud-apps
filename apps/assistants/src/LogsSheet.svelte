<script>
  import Sheet from '@neocloud/uikit/patterns/Sheet.svelte';
  import NavigationStack from '@neocloud/uikit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import EmptyState from '@neocloud/uikit/patterns/EmptyState.svelte';
  import { app, assistantById, showLogs } from './store.svelte.js';

  // The assistant's last lines of output from its most recent chat, newest at the bottom, as a console shows them.
  let open = $state(true);
  const logs = $derived(app.logs);
  const name = $derived(assistantById(logs.id)?.name ?? 'Assistant');
</script>

<Sheet {open} ondismiss={() => (open = false)} onclosed={() => (app.logs = null)} data-testid="logs">
  <NavigationStack bar="solid" largeTitles={false}>
    <Screen title={`${name} Logs`} ground="plain" items={{
      leading: [{ systemItem: 'refresh', label: 'Reload', onselect: () => showLogs(logs.id) }],
      trailing: [{ systemItem: 'done', prominent: true, onselect: () => (open = false) }],
    }}>
      {#if logs.lines === null}
        <EmptyState loading title="Loading Logs" />
      {:else if !logs.lines.length}
        <EmptyState symbol="text.document" title="No Logs" message={logs.note || 'The assistant hasn’t written anything yet.'} />
      {:else}
        <pre>{logs.lines.join('\n')}</pre>
      {/if}
    </Screen>
  </NavigationStack>
</Sheet>

<style>
  /* 12 pt monospaced on SwiftUI's 14 pt lines, as the prototype's logs. */
  pre { margin: 0; padding: 12px 16px 24px; overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere;
    font: 12px/14px ui-monospace, Menlo, monospace; color: var(--ui-color-label); }
</style>
