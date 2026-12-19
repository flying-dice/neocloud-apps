<script>
  import { onMount } from 'svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import EmptyState from '@neocloud/uikit/patterns/EmptyState.svelte';
  import ConfirmAlert from '@neocloud/uikit/patterns/ConfirmAlert.svelte';
  import { readLog, clearLog } from '../shared/log.js';
  import { LOG_ENDPOINT } from './store.svelte.js';

  // What every page and variant wrote to the node (GET api/log, newest first), one section per page load.
  let entries = $state(null);
  let problem = $state('');
  let confirming = $state(false);

  async function load() {
    problem = '';
    try { entries = await readLog(LOG_ENDPOINT); } catch (error) { problem = error.message; }
  }
  async function clear() {
    confirming = false;
    try { await clearLog(LOG_ENDPOINT); await load(); } catch (error) { problem = error.message; }
  }
  onMount(load);

  const time = at => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const sections = $derived.by(() => {
    const bySession = new Map();
    for (const entry of entries ?? []) {
      const key = entry.session + ' ' + entry.page;
      if (!bySession.has(key)) bySession.set(key, { id: key, header: `${entry.page} · ${entry.session}`, rows: [] });
      bySession.get(key).rows.push({ id: 'entry-' + entry.id, stacked: true, title: time(entry.at), value: entry.text, plain: true, mono: true });
    }
    return [...bySession.values()];
  });
  const items = {
    trailing: [
      { systemItem: 'refresh', label: 'Refresh', testid: 'refresh', onselect: load },
      { systemItem: 'trash', label: 'Clear Log', testid: 'clear', onselect: () => (confirming = true) },
    ],
  };
</script>

<Screen title="Log" ground="grouped" {items} data-screen="log" data-testid="log">
  {#if problem}
    <EmptyState symbol="exclamationmark.triangle" title="The Log Didn’t Load" message={problem} action="Try Again" onaction={load} />
  {:else if entries === null}
    <EmptyState loading title="Loading the Log" />
  {:else if !entries.length}
    <EmptyState symbol="list.bullet" title="Nothing Logged" message="Pages write here as they load and change." />
  {:else}
    <GroupedList appearance="insetGrouped" {sections} />
  {/if}
</Screen>

{#if confirming}
  <ConfirmAlert title="Clear the log?" message="Every page’s entries are removed from the node." confirmTitle="Clear Log"
    onconfirm={clear} oncancel={() => (confirming = false)} />
{/if}
