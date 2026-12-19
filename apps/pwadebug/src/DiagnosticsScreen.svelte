<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { describe, summary } from '../shared/measure.js';
  import { app, log } from './store.svelte.js';

  // Every value the browser reports, as label over value, live: the watch in store.svelte.js measures again on each
  // change.
  const sections = $derived([
    {
      id: 'values', header: 'Live', footer: 'Values update as they change. Log Snapshot writes all of them to the shared log.',
      rows: describe(app.metrics).map(([label, value], i) => ({ id: 'value-' + i, stacked: true, title: label, value, plain: true, mono: true })),
    },
    {
      id: 'actions',
      rows: [{ id: 'snapshot', title: 'Log Snapshot', action: true, testid: 'snapshot', onselect: () => log.write('snapshot: ' + summary()) }],
    },
  ]);
</script>

<Screen title="Diagnostics" ground="grouped" data-screen="diagnostics" data-testid="diagnostics">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
